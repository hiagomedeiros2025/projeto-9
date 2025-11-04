<?php
/**
 * ============================================
 * API DE SALVAMENTO DE PROGRESSO - CLAWS AND ASHES
 * ============================================
 * 
 * Este arquivo PHP gerencia o salvamento de progresso do jogo.
 * Funciona como um backend simples que salva os dados em um arquivo JSON.
 * 
 * Funcionalidades:
 * - Recebe dados via POST do jogo
 * - Valida e sanitiza os dados recebidos
 * - Salva em arquivo JSON (progresso_salvo.json)
 * - Suporta múltiplos jogadores (usando nome como chave)
 * - Retorna resposta JSON para o cliente
 * 
 * Nota: Este é um sistema básico sem banco de dados.
 * Para produção, considere usar um banco de dados real.
 */

// Configuração de headers para permitir requisições cross-origin (CORS)
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

// Simula salvamento sem banco de dados - apenas para demonstração PHP
// Recebe os dados do POST e sanitiza
$nome = trim($_POST['nome'] ?? '');
$nivel = intval($_POST['nivel'] ?? 1);
$pontuacao = intval($_POST['pontuacao'] ?? 0);
$moedas = intval($_POST['moedas'] ?? 0);
$checkpoint_x = intval($_POST['checkpoint_x'] ?? 100);
$checkpoint_y = intval($_POST['checkpoint_y'] ?? 400);

// Validação: verifica se o nome foi fornecido
if (empty($nome)) {
    echo json_encode([
        'sucesso' => false,
        'mensagem' => 'Nome do jogador não fornecido'
    ]);
    exit;
}

// Carrega todos os saves existentes do arquivo JSON
$saves = [];
if (file_exists('progresso_salvo.json')) {
    $conteudo = file_get_contents('progresso_salvo.json');
    $saves = json_decode($conteudo, true);
    // Garante que $saves é um array mesmo se o JSON estiver vazio ou inválido
    if (!is_array($saves)) {
        $saves = [];
    }
}

// Cria os dados do save atual com timestamp
$dados = [
    'nivel' => $nivel,
    'pontuacao' => $pontuacao,
    'moedas' => $moedas,
    'checkpoint_x' => $checkpoint_x,
    'checkpoint_y' => $checkpoint_y,
    'data_salvamento' => date('Y-m-d H:i:s')
];

// Salva usando o nome como chave (permite múltiplos jogadores)
$saves[$nome] = $dados;

// Salva tudo de volta no arquivo JSON
// file_put_contents sobrescreve o arquivo completamente
file_put_contents('progresso_salvo.json', json_encode($saves));

// Retorna sucesso com os dados salvos
echo json_encode([
    'sucesso' => true,
    'mensagem' => 'Progresso salvo com PHP! Nome: ' . $nome . ' - Nível: ' . $nivel,
    'dados' => $dados
]);
?>