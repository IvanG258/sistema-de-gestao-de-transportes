<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET');
header('Access-Control-Allow-Headers: Content-Type');

require_once '../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Método não permitido']);
    exit;
}

try {
    $database = new Database();
    $db = $database->getConnection();
    
    // Buscar viagens com informações do transporte
    $sql = "SELECT 
                v.id,
                v.destino,
                v.data_partida,
                v.capacidade_disponivel,
                v.capacidade_ocupada,
                v.valor_arrecadado,
                v.status,
                t.tipo_transporte,
                t.matricula,
                t.capacidade,
                t.capacidade_atual,
                t.ano_fabricacao,
                t.estado
            FROM viagens v
            JOIN transportes t ON v.transporte_id = t.id
            WHERE v.status = 'Agendada' 
            AND v.data_partida > datetime('now')
            ORDER BY v.data_partida ASC";
    
    $stmt = $db->prepare($sql);
    $stmt->execute();
    $viagens = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Para cada viagem, buscar os terminais intermediários
    foreach ($viagens as &$viagem) {
        $sql_terminais = "SELECT nome_terminal, ordem 
                         FROM terminais_intermediarios 
                         WHERE viagem_id = ? 
                         ORDER BY ordem ASC";
        $stmt_terminais = $db->prepare($sql_terminais);
        $stmt_terminais->execute([$viagem['id']]);
        $terminais = $stmt_terminais->fetchAll(PDO::FETCH_ASSOC);
        
        $viagem['terminais_intermediarios'] = $terminais;
        
        // Formatar dados para melhor apresentação
        $viagem['transporte'] = [
            'tipo_transporte' => $viagem['tipo_transporte'],
            'matricula' => $viagem['matricula'],
            'capacidade' => $viagem['capacidade'],
            'capacidade_atual' => $viagem['capacidade_atual'],
            'ano_fabricacao' => $viagem['ano_fabricacao'],
            'estado' => $viagem['estado']
        ];
        
        // Remover campos duplicados
        unset($viagem['tipo_transporte'], $viagem['matricula'], $viagem['capacidade'], 
             $viagem['capacidade_atual'], $viagem['ano_fabricacao'], $viagem['estado']);
    }
    
    echo json_encode([
        'success' => true,
        'viagens' => $viagens
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Erro interno do servidor'
    ]);
}
?>
