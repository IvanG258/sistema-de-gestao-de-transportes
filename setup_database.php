<?php
require_once 'config/database.php';

echo "Inicializando banco de dados...\n";

$database = new Database();
$db = $database->getConnection();

if ($db) {
    echo "Conexão estabelecida com sucesso!\n";
    
    echo "Criando tabelas...\n";
    if ($database->createTables()) {
        echo "Tabelas criadas com sucesso!\n";
        
        echo "Populando banco com dados de exemplo...\n";
        if ($database->populateDatabase()) {
            echo "Banco de dados inicializado com sucesso!\n";
            echo "\n=== CREDENCIAIS DE ACESSO ===\n";
            echo "Administrador:\n";
            echo "  Email: admin@terminal.mz\n";
            echo "  Senha: admin123\n\n";
            echo "Cliente:\n";
            echo "  Email: joao@email.com\n";
            echo "  Senha: cliente123\n";
        } else {
            echo "Erro ao popular banco de dados!\n";
        }
    } else {
        echo "Erro ao criar tabelas!\n";
    }
} else {
    echo "Erro ao conectar com o banco de dados!\n";
}
?>
