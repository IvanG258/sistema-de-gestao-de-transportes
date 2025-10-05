<?php
session_start();
require_once __DIR__ . '/../config/database.php';

class Auth {
    private $db;
    
    public function __construct() {
        $database = new Database();
        $this->db = $database->getConnection();
    }
    
    public function login($email, $senha) {
        try {
            $sql = "SELECT * FROM usuarios WHERE email = ?";
            $stmt = $this->db->prepare($sql);
            $stmt->execute([$email]);
            $usuario = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if ($usuario && hash('sha256', $senha) === $usuario['senha_hash']) {
                // Criar sessão
                $_SESSION['user_id'] = $usuario['id'];
                $_SESSION['user_name'] = $usuario['nome'];
                $_SESSION['user_email'] = $usuario['email'];
                $_SESSION['user_type'] = $usuario['tipo_usuario'];
                $_SESSION['logged_in'] = true;
                
                return [
                    'success' => true,
                    'message' => 'Login realizado com sucesso',
                    'user' => [
                        'id' => $usuario['id'],
                        'nome' => $usuario['nome'],
                        'email' => $usuario['email'],
                        'tipo_usuario' => $usuario['tipo_usuario']
                    ]
                ];
            } else {
                return [
                    'success' => false,
                    'message' => 'Credenciais inválidas'
                ];
            }
        } catch (Exception $e) {
            return [
                'success' => false,
                'message' => 'Erro interno do servidor'
            ];
        }
    }
    
    public function register($dados) {
        try {
            // Verificar se email já existe
            $sql = "SELECT id FROM usuarios WHERE email = ?";
            $stmt = $this->db->prepare($sql);
            $stmt->execute([$dados['email']]);
            
            if ($stmt->fetch()) {
                return [
                    'success' => false,
                    'message' => 'Este e-mail já está cadastrado'
                ];
            }
            
            // Verificar se BI já existe
            $sql = "SELECT id FROM usuarios WHERE bi = ?";
            $stmt = $this->db->prepare($sql);
            $stmt->execute([$dados['bi']]);
            
            if ($stmt->fetch()) {
                return [
                    'success' => false,
                    'message' => 'Este BI já está cadastrado'
                ];
            }
            
            // Inserir novo usuário
            $sql = "INSERT INTO usuarios (nome, bi, sexo, data_nascimento, endereco, telefone, email, senha_hash, local_trabalho_estudo, tipo_usuario) 
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'cliente')";
            
            $stmt = $this->db->prepare($sql);
            $result = $stmt->execute([
                $dados['nome'],
                $dados['bi'],
                $dados['sexo'],
                $dados['data_nascimento'],
                $dados['endereco'],
                $dados['telefone'],
                $dados['email'],
                hash('sha256', $dados['senha']),
                $dados['local_trabalho_estudo'] ?? null
            ]);
            
            if ($result) {
                return [
                    'success' => true,
                    'message' => 'Conta criada com sucesso! Faça login para continuar.'
                ];
            } else {
                return [
                    'success' => false,
                    'message' => 'Erro ao criar conta'
                ];
            }
        } catch (Exception $e) {
            return [
                'success' => false,
                'message' => 'Erro interno do servidor: ' . $e->getMessage()
            ];
        }
    }
    
    public function logout() {
        session_destroy();
        return [
            'success' => true,
            'message' => 'Logout realizado com sucesso'
        ];
    }
    
    public function isLoggedIn() {
        return isset($_SESSION['logged_in']) && $_SESSION['logged_in'] === true;
    }
    
    public function getCurrentUser() {
        if ($this->isLoggedIn()) {
            return [
                'id' => $_SESSION['user_id'],
                'nome' => $_SESSION['user_name'],
                'email' => $_SESSION['user_email'],
                'tipo_usuario' => $_SESSION['user_type']
            ];
        }
        return null;
    }
    
    public function requireLogin() {
        if (!$this->isLoggedIn()) {
            http_response_code(401);
            echo json_encode([
                'success' => false,
                'message' => 'Login necessário'
            ]);
            exit;
        }
    }
    
    public function requireAdmin() {
        $this->requireLogin();
        if ($_SESSION['user_type'] !== 'admin') {
            http_response_code(403);
            echo json_encode([
                'success' => false,
                'message' => 'Acesso negado'
            ]);
            exit;
        }
    }
}
?>
