<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

require_once '../includes/auth.php';
require_once '../config/database.php';

$auth = new Auth();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    // Listar reservas do usuário
    $auth->requireLogin();
    
    try {
        $database = new Database();
        $db = $database->getConnection();
        $user = $auth->getCurrentUser();
        
        $sql = "SELECT 
                    r.id,
                    r.data_reserva,
                    r.status,
                    r.observacoes,
                    v.destino,
                    v.data_partida,
                    t.tipo_transporte,
                    t.matricula,
                    t.estado
                FROM reservas r
                JOIN viagens v ON r.viagem_id = v.id
                JOIN transportes t ON v.transporte_id = t.id
                WHERE r.usuario_id = ?
                ORDER BY r.data_reserva DESC";
        
        $stmt = $db->prepare($sql);
        $stmt->execute([$user['id']]);
        $reservas = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Para cada reserva, buscar os terminais intermediários
        foreach ($reservas as &$reserva) {
            $sql_terminais = "SELECT ti.nome_terminal, ti.ordem 
                             FROM terminais_intermediarios ti
                             JOIN viagens v ON ti.viagem_id = v.id
                             JOIN reservas r ON r.viagem_id = v.id
                             WHERE r.id = ? 
                             ORDER BY ti.ordem ASC";
            $stmt_terminais = $db->prepare($sql_terminais);
            $stmt_terminais->execute([$reserva['id']]);
            $terminais = $stmt_terminais->fetchAll(PDO::FETCH_ASSOC);
            
            $reserva['terminais_intermediarios'] = $terminais;
            
            // Buscar passageiros da reserva
            $sql_passageiros = "SELECT nome, bi, tipo_passageiro 
                               FROM passageiros 
                               WHERE reserva_id = ?";
            $stmt_passageiros = $db->prepare($sql_passageiros);
            $stmt_passageiros->execute([$reserva['id']]);
            $passageiros = $stmt_passageiros->fetchAll(PDO::FETCH_ASSOC);
            
            $reserva['passageiros'] = $passageiros;
        }
        
        echo json_encode([
            'success' => true,
            'reservas' => $reservas
        ]);
        
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'message' => 'Erro interno do servidor'
        ]);
    }
    
} elseif ($method === 'POST') {
    // Criar nova reserva
    $auth->requireLogin();
    
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!$input || !isset($input['viagem_id'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'ID da viagem é obrigatório']);
        exit;
    }
    
    try {
        $database = new Database();
        $db = $database->getConnection();
        $user = $auth->getCurrentUser();
        
        // Verificar se a viagem existe e tem lugares disponíveis
        $sql = "SELECT id, capacidade_disponivel, capacidade_ocupada FROM viagens WHERE id = ? AND status = 'Agendada'";
        $stmt = $db->prepare($sql);
        $stmt->execute([$input['viagem_id']]);
        $viagem = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$viagem) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Viagem não encontrada']);
            exit;
        }
        
        if ($viagem['capacidade_disponivel'] <= $viagem['capacidade_ocupada']) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Não há lugares disponíveis']);
            exit;
        }
        
        // Verificar se o usuário já tem reserva para esta viagem
        $sql = "SELECT id FROM reservas WHERE usuario_id = ? AND viagem_id = ? AND status != 'Cancelada'";
        $stmt = $db->prepare($sql);
        $stmt->execute([$user['id'], $input['viagem_id']]);
        
        if ($stmt->fetch()) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Você já tem uma reserva para esta viagem']);
            exit;
        }
        
        // Iniciar transação
        $db->beginTransaction();
        
        try {
            // Criar reserva
            $sql = "INSERT INTO reservas (usuario_id, viagem_id, status) VALUES (?, ?, 'Aguardando Confirmação')";
            $stmt = $db->prepare($sql);
            $stmt->execute([$user['id'], $input['viagem_id']]);
            $reserva_id = $db->lastInsertId();
            
            // Criar passageiro (o próprio usuário)
            $sql = "INSERT INTO passageiros (reserva_id, nome, bi, tipo_passageiro) 
                    SELECT ?, u.nome, u.bi, 'Adulto' 
                    FROM usuarios u 
                    WHERE u.id = ?";
            $stmt = $db->prepare($sql);
            $stmt->execute([$reserva_id, $user['id']]);
            
            // Atualizar capacidade ocupada da viagem
            $sql = "UPDATE viagens SET capacidade_ocupada = capacidade_ocupada + 1 WHERE id = ?";
            $stmt = $db->prepare($sql);
            $stmt->execute([$input['viagem_id']]);
            
            $db->commit();
            
            echo json_encode([
                'success' => true,
                'message' => 'Reserva criada com sucesso! Confirme no terminal físico.',
                'reserva_id' => $reserva_id
            ]);
            
        } catch (Exception $e) {
            $db->rollBack();
            throw $e;
        }
        
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'message' => 'Erro interno do servidor'
        ]);
    }
    
} elseif ($method === 'DELETE') {
    // Cancelar reserva
    $auth->requireLogin();
    
    $reserva_id = $_GET['id'] ?? null;
    
    if (!$reserva_id) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'ID da reserva é obrigatório']);
        exit;
    }
    
    try {
        $database = new Database();
        $db = $database->getConnection();
        $user = $auth->getCurrentUser();
        
        // Verificar se a reserva existe e pertence ao usuário
        $sql = "SELECT r.id, r.viagem_id, r.status FROM reservas r WHERE r.id = ? AND r.usuario_id = ?";
        $stmt = $db->prepare($sql);
        $stmt->execute([$reserva_id, $user['id']]);
        $reserva = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$reserva) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Reserva não encontrada']);
            exit;
        }
        
        if ($reserva['status'] === 'Confirmada') {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Não é possível cancelar reserva já confirmada']);
            exit;
        }
        
        if ($reserva['status'] === 'Cancelada') {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Reserva já foi cancelada']);
            exit;
        }
        
        // Iniciar transação
        $db->beginTransaction();
        
        try {
            // Cancelar reserva
            $sql = "UPDATE reservas SET status = 'Cancelada' WHERE id = ?";
            $stmt = $db->prepare($sql);
            $stmt->execute([$reserva_id]);
            
            // Liberar lugar na viagem
            $sql = "UPDATE viagens SET capacidade_ocupada = capacidade_ocupada - 1 WHERE id = ?";
            $stmt = $db->prepare($sql);
            $stmt->execute([$reserva['viagem_id']]);
            
            $db->commit();
            
            echo json_encode([
                'success' => true,
                'message' => 'Reserva cancelada com sucesso'
            ]);
            
        } catch (Exception $e) {
            $db->rollBack();
            throw $e;
        }
        
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'message' => 'Erro interno do servidor'
        ]);
    }
    
} else {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Método não permitido']);
}
?>
