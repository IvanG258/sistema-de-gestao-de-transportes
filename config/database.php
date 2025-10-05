<?php
// Configuração do banco de dados
define('DB_HOST', 'localhost');
define('DB_NAME', 'terminal_onibus');
define('DB_USER', 'root');
define('DB_PASS', '');

class Database {
    private $host = DB_HOST;
    private $db_name = DB_NAME;
    private $username = DB_USER;
    private $password = DB_PASS;
    private $conn;

    public function getConnection() {
        $this->conn = null;
        
        try {
            // Usar SQLite para simplicidade
            $this->conn = new PDO("sqlite:" . __DIR__ . "/terminal_onibus.db");
            $this->conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        } catch(PDOException $exception) {
            echo "Erro de conexão: " . $exception->getMessage();
        }
        
        return $this->conn;
    }

    public function createTables() {
        $sql = "
        -- Tabela de usuários
        CREATE TABLE IF NOT EXISTS usuarios (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nome VARCHAR(255) NOT NULL,
            bi VARCHAR(20) UNIQUE NOT NULL,
            sexo VARCHAR(10) NOT NULL,
            data_nascimento DATE NOT NULL,
            endereco TEXT NOT NULL,
            telefone VARCHAR(20) NOT NULL,
            email VARCHAR(255) UNIQUE NOT NULL,
            senha_hash VARCHAR(255) NOT NULL,
            foto_url VARCHAR(255),
            local_trabalho_estudo VARCHAR(255),
            tipo_usuario VARCHAR(10) DEFAULT 'cliente',
            data_cadastro DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        -- Tabela de transportes
        CREATE TABLE IF NOT EXISTS transportes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            tipo_transporte VARCHAR(50) NOT NULL,
            matricula VARCHAR(20) UNIQUE NOT NULL,
            capacidade INTEGER NOT NULL,
            capacidade_atual INTEGER NOT NULL,
            ano_fabricacao INTEGER,
            estado VARCHAR(20) DEFAULT 'Bom',
            data_cadastro DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        -- Tabela de viagens
        CREATE TABLE IF NOT EXISTS viagens (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            destino VARCHAR(100) NOT NULL,
            data_partida DATETIME NOT NULL,
            transporte_id INTEGER NOT NULL,
            capacidade_disponivel INTEGER NOT NULL,
            capacidade_ocupada INTEGER DEFAULT 0,
            valor_arrecadado DECIMAL(10,2) DEFAULT 0.00,
            status VARCHAR(20) DEFAULT 'Agendada',
            data_cadastro DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (transporte_id) REFERENCES transportes(id)
        );

        -- Tabela de terminais intermediários
        CREATE TABLE IF NOT EXISTS terminais_intermediarios (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            viagem_id INTEGER NOT NULL,
            nome_terminal VARCHAR(100) NOT NULL,
            ordem INTEGER NOT NULL,
            FOREIGN KEY (viagem_id) REFERENCES viagens(id)
        );

        -- Tabela de reservas
        CREATE TABLE IF NOT EXISTS reservas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            usuario_id INTEGER NOT NULL,
            viagem_id INTEGER NOT NULL,
            data_reserva DATETIME DEFAULT CURRENT_TIMESTAMP,
            status VARCHAR(20) DEFAULT 'Aguardando Confirmação',
            observacoes TEXT,
            FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
            FOREIGN KEY (viagem_id) REFERENCES viagens(id)
        );

        -- Tabela de passageiros
        CREATE TABLE IF NOT EXISTS passageiros (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            reserva_id INTEGER NOT NULL,
            nome VARCHAR(255) NOT NULL,
            bi VARCHAR(20) NOT NULL,
            tipo_passageiro VARCHAR(20) DEFAULT 'Adulto',
            FOREIGN KEY (reserva_id) REFERENCES reservas(id)
        );
        ";

        try {
            $this->conn->exec($sql);
            return true;
        } catch(PDOException $exception) {
            echo "Erro ao criar tabelas: " . $exception->getMessage();
            return false;
        }
    }

    public function populateDatabase() {
        try {
            // Inserir usuários de exemplo
            $usuarios = [
                [
                    'nome' => 'Administrador do Sistema',
                    'bi' => '123456789',
                    'sexo' => 'Masculino',
                    'data_nascimento' => '1980-01-01',
                    'endereco' => 'Terminal Rodoviário da Beira',
                    'telefone' => '+258 23 123456',
                    'email' => 'admin@terminal.mz',
                    'senha_hash' => hash('sha256', 'admin123'),
                    'tipo_usuario' => 'admin'
                ],
                [
                    'nome' => 'João Silva',
                    'bi' => '987654321',
                    'sexo' => 'Masculino',
                    'data_nascimento' => '1990-05-15',
                    'endereco' => 'Rua da Manga, 123, Beira',
                    'telefone' => '+258 84 123456',
                    'email' => 'joao@email.com',
                    'senha_hash' => hash('sha256', 'cliente123'),
                    'local_trabalho_estudo' => 'Universidade Zambeze',
                    'tipo_usuario' => 'cliente'
                ]
            ];

            foreach ($usuarios as $usuario) {
                $sql = "INSERT INTO usuarios (nome, bi, sexo, data_nascimento, endereco, telefone, email, senha_hash, local_trabalho_estudo, tipo_usuario) 
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
                $stmt = $this->conn->prepare($sql);
                $stmt->execute([
                    $usuario['nome'], $usuario['bi'], $usuario['sexo'], $usuario['data_nascimento'],
                    $usuario['endereco'], $usuario['telefone'], $usuario['email'], $usuario['senha_hash'],
                    $usuario['local_trabalho_estudo'] ?? null, $usuario['tipo_usuario']
                ]);
            }

            // Inserir transportes
            $transportes = [
                ['Ônibus Passageiros', 'BEI-001-AA', 45, 45, 2020, 'Bom'],
                ['Ônibus Escolar', 'BEI-002-BB', 30, 30, 2018, 'Regular'],
                ['Carro Ligeiro', 'BEI-003-CC', 4, 4, 2022, 'Bom'],
                ['Ônibus Passageiros', 'BEI-004-DD', 50, 50, 2019, 'Bom']
            ];

            foreach ($transportes as $transporte) {
                $sql = "INSERT INTO transportes (tipo_transporte, matricula, capacidade, capacidade_atual, ano_fabricacao, estado) 
                        VALUES (?, ?, ?, ?, ?, ?)";
                $stmt = $this->conn->prepare($sql);
                $stmt->execute($transporte);
            }

            // Inserir viagens
            $viagens = [
                ['Maputo', date('Y-m-d H:i:s', strtotime('+1 day 15:30')), 1, 45],
                ['Tete', date('Y-m-d H:i:s', strtotime('+2 days 17:30')), 2, 30],
                ['Quelimane', date('Y-m-d H:i:s', strtotime('+1 day 21:30')), 3, 4],
                ['Nampula', date('Y-m-d H:i:s', strtotime('+3 days 13:30')), 4, 50]
            ];

            foreach ($viagens as $index => $viagem) {
                $sql = "INSERT INTO viagens (destino, data_partida, transporte_id, capacidade_disponivel) 
                        VALUES (?, ?, ?, ?)";
                $stmt = $this->conn->prepare($sql);
                $stmt->execute($viagem);
                
                $viagem_id = $this->conn->lastInsertId();
                
                // Inserir terminais intermediários
                $terminais = [
                    1 => [['Chimoio', 1], ['Inchope', 2]],
                    2 => [['Chimoio', 1], ['Changara', 2]],
                    3 => [['Gorongosa', 1]],
                    4 => [['Chimoio', 1], ['Tete', 2], ['Malawi', 3]]
                ];
                
                if (isset($terminais[$index + 1])) {
                    foreach ($terminais[$index + 1] as $terminal) {
                        $sql = "INSERT INTO terminais_intermediarios (viagem_id, nome_terminal, ordem) VALUES (?, ?, ?)";
                        $stmt = $this->conn->prepare($sql);
                        $stmt->execute([$viagem_id, $terminal[0], $terminal[1]]);
                    }
                }
            }

            return true;
        } catch(PDOException $exception) {
            echo "Erro ao popular banco: " . $exception->getMessage();
            return false;
        }
    }
}
?>
