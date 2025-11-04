// ============ FUNÇÕES DE UI ============
/**
 * Este arquivo contém todas as funções relacionadas à interface do usuário:
 * - Gerenciamento de telas (ranking, nome, menu)
 * - Funções de navegação entre telas
 * - Sistema de salvamento/carregamento de progresso
 * - Controles do jogo
 */

// Variável global para armazenar o nome do jogador atual
let nomeJogador = '';
// Disponibiliza globalmente para o jogo.js poder acessar
window.nomeJogador = '';

/**
 * Exibe o ranking de todos os jogadores ordenado por pontuação.
 * Carrega os saves do localStorage, ordena por pontos (decrescente) e
 * exibe com formatação especial para os top 3 (medalhas 🥇🥈🥉).
 */
function exibirRanking() {
    const saves = carregarTodosSaves();
    const rankingContent = document.getElementById('ranking-content');
    
    // Converte o objeto de saves em array e ordena por pontos
    const jogadores = Object.keys(saves).map(nome => ({
        nome: nome,
        nivel: saves[nome].nivel || 1,
        pontos: saves[nome].pontos || 0,
        moedas: saves[nome].moedas || 0,
        dataSalvamento: saves[nome].dataSalvamento || ''
    }));
    
    // Ordena por pontos (decrescente), depois por nível (decrescente)
    jogadores.sort((a, b) => {
        if (b.pontos !== a.pontos) {
            return b.pontos - a.pontos;
        }
        return b.nivel - a.nivel;
    });
    
    if (jogadores.length === 0) {
        rankingContent.innerHTML = `
            <div class="ranking-vazio">
                🎮 Nenhum jogador registrado ainda!<br>
                <span style="font-size: 1rem; margin-top: 10px; display: block;">Seja o primeiro a jogar!</span>
            </div>
        `;
        return;
    }
    
    let html = '';
    jogadores.forEach((jogador, index) => {
        const pos = index + 1;
        const rankClass = pos === 1 ? 'rank-1' : pos === 2 ? 'rank-2' : pos === 3 ? 'rank-3' : '';
        const medalha = pos === 1 ? '🥇' : pos === 2 ? '🥈' : pos === 3 ? '🥉' : '';
        
        html += `
            <div class="ranking-item ${rankClass}">
                <div class="ranking-pos ${rankClass}">
                    ${medalha} ${pos}º
                </div>
                <div class="ranking-info">
                    <div class="ranking-nome">${jogador.nome}</div>
                    <div class="ranking-detalhes">
                        <span>📍 Nível ${jogador.nivel}</span>
                        <span>💰 ${jogador.moedas} moedas</span>
                    </div>
                </div>
                <div class="ranking-stats">
                    <div class="ranking-pontos">${jogador.pontos.toLocaleString('pt-BR')} pts</div>
                    ${jogador.dataSalvamento ? `<div style="font-size: 0.8rem; color: #888;">${new Date(jogador.dataSalvamento).toLocaleDateString('pt-BR')}</div>` : ''}
                </div>
            </div>
        `;
    });
    
    rankingContent.innerHTML = html;
}

/**
 * Navega da tela de ranking para a tela de nome.
 * Esconde o ranking e mostra o input de nome, focando no campo.
 */
function prosseguirParaNome() {
    document.getElementById('tela-ranking').style.display = 'none';
    document.getElementById('tela-nome').style.display = 'flex';
    document.getElementById('nome-jogador').focus();
}

/**
 * Exibe o ranking a partir do menu principal.
 * Altera os botões para mostrar "Voltar" ao invés de "Continuar".
 */
function verRanking() {
    exibirRanking();
    document.getElementById('menu-principal').style.display = 'none';
    document.getElementById('tela-ranking').style.display = 'flex';
    // Mostra botão voltar e esconde botão continuar
    document.getElementById('btn-continuar-ranking').style.display = 'none';
    document.getElementById('btn-voltar-ranking').style.display = 'block';
}

/**
 * Volta do ranking para o menu principal.
 * Restaura os botões para mostrar "Continuar" ao invés de "Voltar".
 */
function voltarDoRanking() {
    document.getElementById('tela-ranking').style.display = 'none';
    document.getElementById('menu-principal').style.display = 'flex';
    // Mostra botão continuar e esconde botão voltar
    document.getElementById('btn-continuar-ranking').style.display = 'block';
    document.getElementById('btn-voltar-ranking').style.display = 'none';
}

// Inicializa o ranking quando a página carrega
window.addEventListener('DOMContentLoaded', () => {
    exibirRanking();
});

/**
 * Valida e confirma o nome do jogador.
 * 
 * Validações:
 * - Nome não pode estar vazio
 * - Mínimo de 2 caracteres
 * - Apenas letras, números e underline (sem caracteres especiais)
 * 
 * Se válido, salva o nome globalmente e navega para o menu principal.
 * Verifica se já existe save com esse nome para informar o jogador.
 */
function confirmarNome() {
    const inputNome = document.getElementById('nome-jogador');
    const mensagemNome = document.getElementById('mensagem-nome');
    const nome = inputNome.value.trim();
    
    if (!nome) {
        mensagemNome.textContent = '⚠️ Por favor, digite um nome!';
        mensagemNome.style.color = '#ff6b6b';
        return;
    }
    
    if (nome.length < 2) {
        mensagemNome.textContent = '⚠️ O nome deve ter pelo menos 2 caracteres!';
        mensagemNome.style.color = '#ff6b6b';
        return;
    }
    
    // Remove caracteres especiais que podem causar problemas
    const nomeLimpo = nome.replace(/[^a-zA-Z0-9_]/g, '');
    if (nomeLimpo !== nome) {
        mensagemNome.textContent = '⚠️ Use apenas letras, números e underline!';
        mensagemNome.style.color = '#ff6b6b';
        return;
    }
    
    nomeJogador = nomeLimpo;
    window.nomeJogador = nomeLimpo; // Disponibiliza globalmente
    
    // Verifica se já existe um save com esse nome
    const saves = carregarTodosSaves();
    if (saves[nomeJogador]) {
        mensagemNome.textContent = `✅ Carregando progresso de "${nomeJogador}"...`;
        mensagemNome.style.color = '#4caf50';
    } else {
        mensagemNome.textContent = `✨ Criando novo save para "${nomeJogador}"...`;
        mensagemNome.style.color = '#4caf50';
    }
    
    // Esconde a tela de nome e mostra o menu principal
    setTimeout(() => {
        document.getElementById('tela-nome').style.display = 'none';
        document.getElementById('menu-principal').style.display = 'flex';
        // Atualiza o ranking quando entrar no menu principal
        exibirRanking();
    }, 500);
}

/**
 * Carrega todos os saves do localStorage.
 * 
 * @returns {Object} Objeto com todos os saves, onde a chave é o nome do jogador
 *                   Retorna objeto vazio se não houver saves ou houver erro.
 */
function carregarTodosSaves() {
    const salvo = localStorage.getItem('clawsAndAshesSaves');
    if (salvo) {
        try {
            return JSON.parse(salvo);
        } catch (e) {
            return {};
        }
    }
    return {};
}

/**
 * Mostra a tela de controles (não implementada completamente no HTML).
 * Atualiza informações do jogador se o jogo já foi iniciado.
 */
function mostrarTelaControles() {
    document.getElementById('menu-principal').style.display = 'none';
    document.getElementById('tela-controles').style.display = 'block';
    
    // Atualiza informações do jogador se o jogo já foi iniciado
    if (typeof game !== 'undefined' && game.player) {
        const healthPercent = (game.player.health / game.player.maxHealth * 100);
        document.getElementById('health-fill-controles').style.width = healthPercent + '%';
        document.getElementById('moedas-controles').textContent = game.moedas;
        document.getElementById('pontos-controles').textContent = game.pontos;
    } else {
        // Valores padrão se o jogo ainda não foi iniciado
        document.getElementById('health-fill-controles').style.width = '100%';
        document.getElementById('moedas-controles').textContent = '0';
        document.getElementById('pontos-controles').textContent = '0';
    }
}

function voltarTelaControles() {
    document.getElementById('tela-controles').style.display = 'none';
    document.getElementById('menu-principal').style.display = 'flex';
}

/**
 * Exibe uma mensagem com informações sobre os controles do jogo.
 * Mostra atalhos de teclado, objetivo e dicas de gameplay.
 */
function mostrarControles() {
    const msg = `
        🎮 CONTROLES:
        
        ← → ou A D = Mover
        ↑ ou Espaço = Pular (pressione 2x para pulo duplo)
        X = Atacar para direita | Z = Atacar para esquerda
        C = Avançar para o próximo nível
        P ou ESC = Pausar
        
        🎯 OBJETIVO:
        Derrote todos os cachorros para avançar de nível!
        Colete moedas para aumentar sua pontuação.
        
        💡 DICAS:
        - Atravesse plataformas pulando por baixo!
        - Sair da tela te leva pro outro lado!
        - Inimigos só machucam quando atacam!
        - Use a tecla C para avançar de nível quando quiser!
    `;
    mostrarMensagem(msg);
}

/**
 * Exibe uma mensagem temporária no centro da tela durante o jogo.
 * 
 * @param {string} texto - Texto da mensagem (pode conter quebras de linha \n)
 * A mensagem desaparece automaticamente após 3 segundos.
 */
function mostrarMensagem(texto) {
    const msg = document.getElementById('mensagem');
    msg.innerHTML = texto.replace(/\n/g, '<br>');
    msg.style.display = 'block';
    
    setTimeout(() => {
        msg.style.display = 'none';
    }, 3000);
}

/**
 * Inicia o jogo principal.
 * 
 * Validações:
 * - Verifica se o nome do jogador foi informado
 * 
 * Ações:
 * - Esconde o menu e mostra o canvas do jogo
 * - Inicializa o contexto de áudio
 * - Carrega o progresso salvo do jogador
 * - Inicializa o jogo
 * - Inicia o game loop
 */
function iniciarJogo() {
    if (!nomeJogador) {
        mostrarMensagem('⚠️ Por favor, digite um nome primeiro!');
        return;
    }
    
    document.getElementById('menu-principal').style.display = 'none';
    document.getElementById('game-canvas').style.display = 'block';
    document.getElementById('hud').style.display = 'block';
    document.getElementById('controls-info').style.display = 'block';
    
    // Inicializa o contexto de áudio (necessário após interação do usuário)
    if (typeof soundManager !== 'undefined') {
        soundManager.resumeAudioContext();
    }
    
    gameState = 'playing';
    game.carregarProgressoPorNome(nomeJogador);
    game.init();
    
    if (animationId) cancelAnimationFrame(animationId);
    lastTime = performance.now();
    gameLoop(lastTime);

    mostrarMensagem(`Bem-vindo, ${nomeJogador}! 🐱⚔️`);
}

/**
 * Pausa o jogo e exibe o menu de pausa.
 * Altera o estado do jogo para 'paused'.
 */
function pausarJogo() {
    gameState = 'paused';
    document.getElementById('menu-pausa').style.display = 'block';
}

/**
 * Continua o jogo após pausar.
 * Esconde o menu de pausa e restaura o estado 'playing'.
 */
function continuarJogo() {
    gameState = 'playing';
    document.getElementById('menu-pausa').style.display = 'none';
    lastTime = performance.now();
}

/**
 * Reinicia o nível atual.
 * Restaura a vida do jogador para o máximo e reposiciona no checkpoint.
 * Não recria os inimigos (eles permanecem como estavam).
 */
function reiniciarJogo() {
    game.player.health = game.player.maxHealth;
    game.player.x = game.checkpoint.x;
    game.player.y = game.checkpoint.y;
    game.player.state = 'idle';
    
    continuarJogo();
    mostrarMensagem('Jogo reiniciado!');
}

/**
 * Volta para o menu principal.
 * Salva o progresso atual antes de recarregar a página.
 * Cancela qualquer animação em andamento.
 */
function voltarMenuPrincipal() {
    if (typeof game !== 'undefined') {
        game.salvarProgresso();
    }
    location.reload(true);
    
    gameState = 'menu';
    document.getElementById('menu-pausa').style.display = 'none';
    document.getElementById('tela-controles').style.display = 'none';
    document.getElementById('game-canvas').style.display = 'none';
    document.getElementById('hud').style.display = 'none';
    document.getElementById('controls-info').style.display = 'none';
    document.getElementById('menu-principal').style.display = 'flex';
    
    if (animationId) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }
    location.reload();
}

/**
 * Alias para voltarMenuPrincipal().
 * Mantida para compatibilidade com código antigo.
 */
function menuPrincipal() {
    voltarMenuPrincipal();
}

/**
 * Sistema de auto-save automático.
 * Salva o progresso do jogo a cada 30 segundos enquanto o jogo está rodando.
 * Isso garante que o progresso não seja perdido mesmo se o navegador fechar.
 */
setInterval(() => {
    if (gameState === 'playing') {
        game.salvarProgresso();
    }
}, 30000);