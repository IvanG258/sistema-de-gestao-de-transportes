<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

require_once '../includes/auth.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Método não permitido']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);

// Validar campos obrigatórios
$required_fields = ['nome', 'bi', 'sexo', 'data_nascimento', 'endereco', 'telefone', 'email', 'senha'];
$missing_fields = [];

foreach ($required_fields as $field) {
    if (!isset($input[$field]) || empty(trim($input[$field]))) {
        $missing_fields[] = $field;
    }
}

if (!empty($missing_fields)) {
    http_response_code(400);
    echo json_encode([
        'success' => false, 
        'message' => 'Campos obrigatórios não preenchidos: ' . implode(', ', $missing_fields)
    ]);
    exit;
}

// Validar email
if (!filter_var($input['email'], FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Email inválido']);
    exit;
}

// Validar senha
if (strlen($input['senha']) < 6) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Senha deve ter pelo menos 6 caracteres']);
    exit;
}

// Validar data de nascimento
$data_nascimento = DateTime::createFromFormat('Y-m-d', $input['data_nascimento']);
if (!$data_nascimento) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Data de nascimento inválida']);
    exit;
}

// Verificar se é maior de idade
$hoje = new DateTime();
$idade = $hoje->diff($data_nascimento)->y;
if ($idade < 18) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Deve ser maior de 18 anos']);
    exit;
}

$auth = new Auth();
$result = $auth->register($input);

if ($result['success']) {
    http_response_code(201);
} else {
    http_response_code(400);
}

echo json_encode($result);
?>
