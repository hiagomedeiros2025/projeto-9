// ============ CONFIGURAÇÃO E VARIÁVEIS GLOBAIS ============
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

// Física
const GRAVITY = 1800;
const JUMP_FORCE = -600;
const MOVE_SPEED = 200;
const ATTACK_DURATION = 400;
const IFRAME_DURATION = 500;

// Game Loop
let lastTime = 0;
let animationId = null;

// ============ SISTEMA DE SONS ============
class SoundManager {
    constructor() {
        this.audioContext = null;
        this.ambientSounds = {};
        this.currentAmbient = null;
        this.initAudioContext();
    }

    initAudioContext() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.log('Web Audio API não suportada');
        }
    }

    // Força inicialização do AudioContext (necessário em alguns navegadores)
    resumeAudioContext() {
        if (this.audioContext && this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }
    }

    playTone(frequency, duration, type = 'sine', volume = 0.3) {
        if (!this.audioContext) return;
        
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        
        oscillator.frequency.value = frequency;
        oscillator.type = type;
        
        gainNode.gain.setValueAtTime(volume, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);
        
        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + duration);
    }

    playSound(frequencies, durations, type = 'sine', volume = 0.3) {
        if (!this.audioContext) return;
        
        frequencies.forEach((freq, i) => {
            setTimeout(() => {
                this.playTone(freq, durations[i] || 0.1, type, volume);
            }, i * 50);
        });
    }

    // Som de ataque
    playAttackSound() {
        this.playSound([400, 500, 350], [0.05, 0.05, 0.08], 'square', 0.2);
    }

    // Som de coletar moeda
    playCoinSound() {
        this.playSound([800, 1000, 1200], [0.08, 0.06, 0.1], 'sine', 0.15);
    }

    // Som de morte do gato
    playDeathSound() {
        this.playSound([200, 150, 100, 80], [0.15, 0.2, 0.25, 0.3], 'sawtooth', 0.25);
    }

    // Som de pulo
    playJumpSound() {
        this.playTone(300, 0.1, 'sine', 0.1);
    }

    // Som de dano recebido
    playDamageSound() {
        this.playSound([150, 100], [0.1, 0.15], 'sawtooth', 0.2);
    }

    // Som de inimigo morto
    playEnemyDeathSound() {
        this.playSound([300, 250, 200], [0.08, 0.1, 0.12], 'square', 0.15);
    }

    // Som ambiente - Chuva
    startRainAmbient() {
        if (this.currentAmbient) {
            this.stopAmbient();
        }
        
        if (!this.audioContext) return;
        
        const bufferSize = 4096;
        const noise = this.audioContext.createScriptProcessor(bufferSize, 1, 1);
        const output = this.audioContext.createGain();
        
        noise.onaudioprocess = (e) => {
            const outputData = e.outputBuffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                outputData[i] = (Math.random() * 2 - 1) * 0.1;
            }
        };
        
        output.gain.value = 0.15;
        noise.connect(output);
        output.connect(this.audioContext.destination);
        
        this.currentAmbient = { node: noise, output: output };
        this.ambientSounds['rain'] = this.currentAmbient;
    }

    // Som ambiente - Cidade
    startCityAmbient() {
        if (this.currentAmbient) {
            this.stopAmbient();
        }
        
        if (!this.audioContext) return;
        
        const interval = setInterval(() => {
            if (Math.random() > 0.7) {
                // Som de carro passando
                this.playTone(100 + Math.random() * 50, 0.3, 'sawtooth', 0.05);
            }
            if (Math.random() > 0.85) {
                // Som de buzina
                this.playSound([400, 500], [0.1, 0.15], 'square', 0.08);
            }
        }, 2000);
        
        this.currentAmbient = { interval: interval };
        this.ambientSounds['city'] = this.currentAmbient;
    }

    // Som ambiente - Dia ensolarado (pássaros)
    startSunnyAmbient() {
        if (this.currentAmbient) {
            this.stopAmbient();
        }
        
        if (!this.audioContext) return;
        
        const interval = setInterval(() => {
            if (Math.random() > 0.6) {
                // Som de pássaro
                const freq = 800 + Math.random() * 600;
                this.playSound([freq, freq * 1.2, freq * 1.4], [0.1, 0.08, 0.12], 'sine', 0.08);
            }
        }, 3000);
        
        this.currentAmbient = { interval: interval };
        this.ambientSounds['sunny'] = this.currentAmbient;
    }

    // Som ambiente - Noite (vento)
    startNightAmbient() {
        if (this.currentAmbient) {
            this.stopAmbient();
        }
        
        if (!this.audioContext) return;
        
        const bufferSize = 4096;
        const noise = this.audioContext.createScriptProcessor(bufferSize, 1, 1);
        const filter = this.audioContext.createBiquadFilter();
        const output = this.audioContext.createGain();
        
        filter.type = 'lowpass';
        filter.frequency.value = 200;
        
        noise.onaudioprocess = (e) => {
            const outputData = e.outputBuffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                outputData[i] = (Math.random() * 2 - 1) * 0.05;
            }
        };
        
        output.gain.value = 0.1;
        noise.connect(filter);
        filter.connect(output);
        output.connect(this.audioContext.destination);
        
        this.currentAmbient = { node: noise, output: output };
        this.ambientSounds['night'] = this.currentAmbient;
    }

    stopAmbient() {
        if (this.currentAmbient) {
            if (this.currentAmbient.interval) {
                clearInterval(this.currentAmbient.interval);
            }
            if (this.currentAmbient.node) {
                this.currentAmbient.node.disconnect();
            }
            if (this.currentAmbient.output) {
                this.currentAmbient.output.disconnect();
            }
            this.currentAmbient = null;
        }
    }

    // Atualiza som ambiente baseado no cenário
    updateAmbient(scenarioType) {
        this.stopAmbient();
        
        // Mapeamento conforme drawBackground:
        // scenarioType 0 = nivel 1 → drawBackground: nivel % 4 = 1 → Noite
        // scenarioType 1 = nivel 2 → drawBackground: nivel % 4 = 2 → Dia
        // scenarioType 2 = nivel 3 → drawBackground: nivel % 4 = 3 → Pôr do sol
        // scenarioType 3 = nivel 4 → drawBackground: nivel % 4 = 0 → Chuva
        switch(scenarioType) {
            case 0: // Nível 1 - Noite
                this.startNightAmbient();
                break;
            case 1: // Nível 2 - Dia
                this.startSunnyAmbient();
                break;
            case 2: // Nível 3 - Pôr do sol/Cidade
                this.startCityAmbient();
                break;
            case 3: // Nível 4 - Chuva
                this.startRainAmbient();
                break;
        }
    }
}

// Instância global do gerenciador de sons
const soundManager = new SoundManager();

// ============ GAME MANAGER ============

class Game {
    constructor() {
        this.player = null;
        this.enemies = [];
        this.platforms = [];
        this.coins = [];
        this.background = null;
        this.nivel = 1;
        this.pontos = 0;
        this.moedas = 0;
        this.checkpoint = {x: 100, y: 400};
        this.animFrame = 0;
        this.nomeJogador = ''; // Armazena o nome do jogador
        
        this.keys = {};
        this._canAdvanceByKey = true; // evita repetição ao segurar a tecla
        this._isAdvancingLevel = false; // proteção contra múltiplas chamadas de próximo nível
        this.setupControls();
    }

    setupControls() {
        window.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true;
            
            if (gameState === 'playing') {
                if (e.key === 'p' || e.key === 'Escape') {
                    pausarJogo();
                }
                if (e.key === ' ' || e.key === 'ArrowUp') {
                    this.player.jump();
                }
                // X ataca para direita, Z ataca para esquerda
                if (e.key === 'x') {
                    if (this.player.attack(1)) { // Direita
                        soundManager.playAttackSound();
                        this.checkAttackHits();
                    }
                }
                if (e.key === 'z') {
                    if (this.player.attack(-1)) { // Esquerda
                        soundManager.playAttackSound();
                        this.checkAttackHits();
                    }
                }

                // Avançar de nível ao pressionar "c"
                if (e.key.toLowerCase() === 'c' && this._canAdvanceByKey && !this._isAdvancingLevel) {
                    this._canAdvanceByKey = false;
                    this.proximoNivel();
                }
            }
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;

            // Libera o avanço na próxima pressão da tecla "c"
            if (e.key.toLowerCase() === 'c') {
                this._canAdvanceByKey = true;
            }
        });
    }

    init() {
        this.player = new Player(100, 400);
        
        // Verifica se há um save carregado (verificando se checkpoint foi definido por carregarProgressoPorNome)
        // Se não há save, inicia com valores padrão para novo jogo
        const saves = this.carregarTodosSaves();
        const nomeJogador = typeof window !== 'undefined' && window.nomeJogador ? window.nomeJogador : '';
        
        if (!nomeJogador || !saves[nomeJogador]) {
            // Novo jogo - valores padrão
            this.nivel = 1;
            this.moedas = 100;
            this.pontos = 0;
            this.checkpoint = {x: 100, y: 400};
        }
        // Se há save, os valores já foram carregados por carregarProgressoPorNome
        
        // Posiciona o jogador no checkpoint
        this.player.x = this.checkpoint.x;
        this.player.y = this.checkpoint.y;
        
        this.criarNivel();
        this.atualizarHUD();
    }

    criarNivel() {
        this.platforms = [];
        this.enemies = [];
        this.coins = [];
        
        // Atualiza som ambiente baseado no cenário
        // Mapeamento: nivel 1 = noite (0), nivel 2 = dia (1), nivel 3 = pôr do sol (2), nivel 4 = chuva (3)
        const scenarioType = (this.nivel - 1) % 4;
        soundManager.updateAmbient(scenarioType);

        // Layout das plataformas varia por nível
        const levelLayout = this.nivel % 5;
        
        // Chão sempre presente
        this.platforms.push(new Platform(0, 550, 1000, 50));
        
        if (levelLayout === 1) {
            // Layout 1: Plataformas escalonadas
            this.platforms.push(new Platform(200, 450, 150, 20));
            this.platforms.push(new Platform(450, 350, 150, 20));
            this.platforms.push(new Platform(700, 450, 150, 20));
            this.platforms.push(new Platform(300, 250, 200, 20));
            this.platforms.push(new Platform(600, 150, 150, 20));
        } else if (levelLayout === 2) {
            // Layout 2: Plataformas em linha
            this.platforms.push(new Platform(100, 400, 120, 20));
            this.platforms.push(new Platform(280, 400, 120, 20));
            this.platforms.push(new Platform(460, 400, 120, 20));
            this.platforms.push(new Platform(640, 400, 120, 20));
            this.platforms.push(new Platform(820, 400, 100, 20));
            this.platforms.push(new Platform(400, 250, 200, 20));
        } else if (levelLayout === 3) {
            // Layout 3: Plataformas em pirâmide
            this.platforms.push(new Platform(450, 450, 100, 20));
            this.platforms.push(new Platform(300, 350, 120, 20));
            this.platforms.push(new Platform(580, 350, 120, 20));
            this.platforms.push(new Platform(150, 250, 100, 20));
            this.platforms.push(new Platform(750, 250, 100, 20));
            this.platforms.push(new Platform(400, 150, 200, 20));
        } else if (levelLayout === 4) {
            // Layout 4: Plataformas labirinto
            this.platforms.push(new Platform(100, 450, 200, 20));
            this.platforms.push(new Platform(400, 450, 200, 20));
            this.platforms.push(new Platform(700, 450, 200, 20));
            this.platforms.push(new Platform(250, 300, 150, 20));
            this.platforms.push(new Platform(600, 300, 150, 20));
            this.platforms.push(new Platform(400, 150, 200, 20));
        } else {
            // Layout 0: Plataformas zigzag
            this.platforms.push(new Platform(150, 450, 120, 20));
            this.platforms.push(new Platform(350, 380, 120, 20));
            this.platforms.push(new Platform(550, 310, 120, 20));
            this.platforms.push(new Platform(750, 380, 120, 20));
            this.platforms.push(new Platform(200, 220, 150, 20));
            this.platforms.push(new Platform(600, 150, 150, 20));
        }

        // Boss a cada 5 fases
        if (this.nivel % 5 === 0) {
            // Apenas um boss
            const bossX = 500;
            const bossY = 400;
            this.enemies.push(new Enemy(bossX, bossY, 'basic', true));
        } else {
            // Inimigos normais baseados no nível
            const enemyCount = Math.min(3 + Math.floor(this.nivel / 2), 8);
            const enemyTypes = ['basic', 'fast', 'tank'];
            
            for (let i = 0; i < enemyCount; i++) {
                const x = 250 + i * 150;
                const y = 400;
                
                // A partir do nível 3, começa a ter inimigos mais fortes
                let type = 'basic';
                if (this.nivel >= 5) {
                    type = enemyTypes[i % 3];
                } else if (this.nivel >= 3) {
                    type = i % 2 === 0 ? 'basic' : 'fast';
                }
                
                this.enemies.push(new Enemy(x, y, type));
            }
        }

        // Moedas (mais moedas em níveis mais altos)
        const coinCount = 10 + Math.floor(this.nivel / 2);
        for (let i = 0; i < coinCount; i++) {
            const x = 100 + i * (800 / coinCount);
            const y = 150 + Math.sin(i) * 150 + Math.random() * 50;
            this.coins.push(new Coin(x, y));
        }
    }

    update(deltaTime) {
        if (this.player.state === 'dead') {
            // Só respawn se realmente morreu
            if (!this.playerDeadHandled) {
                this.playerDeadHandled = true;
                soundManager.playDeathSound();
                setTimeout(() => {
                    this.respawn();
                    this.playerDeadHandled = false;
                }, 2000);
            }
            return;
        }

        // Input do jogador (com boost de velocidade)
        this.player.vx = 0;
        const moveSpeed = MOVE_SPEED * (1 + this.player.powerups.speedBoost);
        if (this.keys['arrowright'] || this.keys['d']) {
            this.player.vx = moveSpeed;
            if (!this.player.attacking) {
                this.player.facing = 1;
            }
        }
        if (this.keys['arrowleft'] || this.keys['a']) {
            this.player.vx = -moveSpeed;
            if (!this.player.attacking) {
                this.player.facing = -1;
            }
        }

        // Update entities
        this.player.update(deltaTime);
        
        // Wrap around nas bordas da tela (teleporte)
        if (this.player.x + this.player.width < 0) {
            this.player.x = canvas.width;
        } else if (this.player.x > canvas.width) {
            this.player.x = -this.player.width;
        }
        
        this.enemies.forEach(enemy => {
            enemy.update(deltaTime, this.player);
            if (enemy.state === 'dead') return;
            
            // Colisão com jogador (apenas quando inimigo está atacando)
            if (enemy.state === 'attack' && this.checkCollision(this.player, enemy) && !this.player.invincible) {
                this.player.takeDamage(enemy.damage);
                soundManager.playDamageSound();
                this.atualizarHUD();
                
                // Knockback no jogador (aumentado para sentir o impacto)
                const knockbackDir = enemy.x > this.player.x ? -1 : 1;
                this.player.vx = knockbackDir * 400;
                this.player.vy = -300;
            }
        });

        this.coins.forEach(coin => {
            if (!coin.collected && this.checkCollision(this.player, coin)) {
                if (coin.collect(this.player)) {
                    soundManager.playCoinSound();
                    this.moedas++;
                    this.pontos += 10;
                    this.atualizarHUD();
                }
            }
            coin.update(deltaTime);
        });

        // Física de plataformas
        this.handlePlatformCollisions();

        // Morte por queda
        if (this.player.y > 650) {
            this.player.health = 0;
            this.player.state = 'dead';
            soundManager.playDeathSound();
        }
    }

    checkAttackHits() {
        const hitbox = this.player.getAttackHitbox();
        if (!hitbox) return;

        this.enemies.forEach(enemy => {
            if (enemy.state === 'dead') return;
            
            if (this.checkCollision(hitbox, enemy)) {
                // Dano equilibrado usando o sistema de powerups
                const damage = this.player.getAttackDamage();
                const knockbackDir = this.player.attackDirection || this.player.facing;
                enemy.vx = knockbackDir * 600; // Knockback horizontal
                enemy.vy = -400; // Knockback vertical
                
                if (enemy.takeDamage(damage)) {
                    this.pontos += 50;
                    if (enemy.state === 'dead') {
                        soundManager.playEnemyDeathSound();
                        this.pontos += 100;
                        if (enemy.isBoss) {
                            this.pontos += 500; // Bônus extra para boss
                        }
                    }
                    this.atualizarHUD();
                }
            }
        });
    }

    // ========== CORREÇÃO 2: FÍSICA DO CHÃO MELHORADA ==========
    handlePlatformCollisions() {
        this.player.onGround = false;
        
        this.platforms.forEach(platform => {
            const playerBottom = this.player.y + this.player.height;
            const playerTop = this.player.y;
            const platformTop = platform.y;
            const platformBottom = platform.y + platform.height;
            
            // Verifica se o jogador está horizontalmente alinhado com a plataforma
            const horizontalOverlap = this.player.x < platform.x + platform.width &&
                                     this.player.x + this.player.width > platform.x;
            
            if (horizontalOverlap) {
                // Colisão de cima (pousa na plataforma)
                if (this.player.vy >= 0 && 
                    playerBottom >= platformTop && 
                    playerBottom <= platformTop + 15 &&
                    this.player.y < platformTop) {
                    this.player.y = platformTop - this.player.height;
                    this.player.vy = 0;
                    this.player.onGround = true;
                }
                // Colisão de baixo (bate a cabeça) - ATRAVESSA se estiver pulando
                else if (this.player.vy < 0 && 
                         playerTop <= platformBottom && 
                         playerTop >= platformBottom - 15) {
                    // NÃO BLOQUEIA - permite atravessar
                }
            }
        });

        // ========== EXPLICAÇÃO DA CORREÇÃO 2 ==========
        // PROBLEMA: Inimigos caíam do cenário e desapareciam
        // SOLUÇÃO: 
        // 1. Física de colisão mais precisa (aumentei tolerância para 20px)
        // 2. Adicionei verificação para impedir que caiam abaixo do chão (y > 520)
        // 3. Se caírem, são reposicionados automaticamente no chão
        
        // Inimigos nas plataformas - FÍSICA CORRIGIDA
        this.enemies.forEach(enemy => {
            enemy.onGround = false;
            this.platforms.forEach(platform => {
                const enemyBottom = enemy.y + enemy.height;
                const platformTop = platform.y;
                
                // Verifica se o inimigo está horizontalmente alinhado com a plataforma
                const horizontalOverlap = enemy.x < platform.x + platform.width &&
                                         enemy.x + enemy.width > platform.x;
                
                if (horizontalOverlap) {
                    // Colisão de cima (pousa na plataforma) - MAIS PRECISA
                    if (enemy.vy >= 0 && 
                        enemyBottom >= platformTop && 
                        enemyBottom <= platformTop + 20 &&
                        enemy.y < platformTop) {
                        enemy.y = platformTop - enemy.height;
                        enemy.vy = 0;
                        enemy.onGround = true;
                    }
                }
            });
            
            // NOVO: Impede inimigos de caírem do mundo
            if (enemy.y > 520 && enemy.onGround === false) {
                enemy.y = 520 - enemy.height;
                enemy.vy = 0;
                enemy.onGround = true;
            }
        });
    }

    checkCollision(a, b) {
        return a.x < b.x + b.width &&
               a.x + a.width > b.x &&
               a.y < b.y + b.height &&
               a.y + a.height > b.y;
    }

    respawn() {
        const powerupsAntigos = this.player.powerups;
        const maxHealthAntigo = this.player.maxHealth;
        this.player = new Player(this.checkpoint.x, this.checkpoint.y);
        // Preserva powerups e vida máxima
        this.player.powerups = powerupsAntigos;
        this.player.maxHealth = maxHealthAntigo;
        this.player.health = this.player.maxHealth;
        this.criarNivel(); // Recria os inimigos
        mostrarMensagem('💀 Você morreu! Respawn no checkpoint...');
    }

    // ========== CORREÇÃO 1: NÍVEIS EM SEQUÊNCIA ==========
    proximoNivel() {
        // Proteção contra múltiplas chamadas
        if (this._isAdvancingLevel) {
            return;
        }
        
        this._isAdvancingLevel = true;
        
        // ========== EXPLICAÇÃO DA CORREÇÃO 1 ==========
        // PROBLEMA: Nível pulava de 1 para 400+
        // CAUSA: Código anterior tinha this.nivel = this.nivel + Math.floor(Math.random() * 100)
        // SOLUÇÃO: Agora usa apenas this.nivel++ (incrementa +1)
        // RESULTADO: Níveis seguem 1 → 2 → 3 → 4 → 5 corretamente
        
        this.nivel++; // CORREÇÃO: apenas incrementa +1
        this.pontos += 500;
        this.checkpoint = {x: 100, y: 400};
        
        const cenarios = ['noturno 🌙', 'dia ensolarado ☀️', 'pôr do sol 🌅', 'tempestade ⛈️'];
        const cenarioAtual = cenarios[this.nivel % 4];
        
        let mensagemBonus = '';
        if (this.nivel % 5 === 0) {
            mensagemBonus = '\n🎉 MARCO DE 5 NÍVEIS! +1000 PONTOS BÔNUS!';
            this.pontos += 1000;
        }
        
        mostrarMensagem(`✨ Nível ${this.nivel - 1} completo! +500 pontos\n🗺️ Próximo cenário: ${cenarioAtual}${mensagemBonus}`);
        
        // Mostra powerups no final de cada fase
        setTimeout(() => {
            this.mostrarPowerups();
        }, 2000);
    }
    
    mostrarPowerups() {
        // Cria 3 powerups aleatórios - upgrades menores e incrementais
        const powerupsDisponiveis = [
            { id: 'damage1', nome: '⚔️ Ataque Leve', desc: '+3% Dano', custo: 25, tipo: 'damageBoost', valor: 0.03 },
            { id: 'damage2', nome: '⚔️ Ataque Médio', desc: '+5% Dano', custo: 40, tipo: 'damageBoost', valor: 0.05 },
            { id: 'damage3', nome: '⚔️ Ataque Forte', desc: '+8% Dano', custo: 60, tipo: 'damageBoost', valor: 0.08 },
            { id: 'health1', nome: '❤️ Vida Pequena', desc: '+5 Vida Máxima', custo: 20, tipo: 'healthBoost', valor: 5 },
            { id: 'health2', nome: '❤️ Vida Média', desc: '+10 Vida Máxima', custo: 35, tipo: 'healthBoost', valor: 10 },
            { id: 'health3', nome: '❤️ Vida Grande', desc: '+15 Vida Máxima', custo: 50, tipo: 'healthBoost', valor: 15 },
            { id: 'speed1', nome: '⚡ Velocidade Leve', desc: '+3% Velocidade', custo: 20, tipo: 'speedBoost', valor: 0.03 },
            { id: 'speed2', nome: '⚡ Velocidade Média', desc: '+5% Velocidade', custo: 35, tipo: 'speedBoost', valor: 0.05 },
            { id: 'speed3', nome: '⚡ Velocidade Alta', desc: '+8% Velocidade', custo: 55, tipo: 'speedBoost', valor: 0.08 },
            { id: 'jump1', nome: '🦘 Pulo Leve', desc: '+3% Força de Pulo', custo: 18, tipo: 'jumpBoost', valor: 0.03 },
            { id: 'jump2', nome: '🦘 Pulo Médio', desc: '+5% Força de Pulo', custo: 30, tipo: 'jumpBoost', valor: 0.05 },
            { id: 'jump3', nome: '🦘 Pulo Alto', desc: '+8% Força de Pulo', custo: 45, tipo: 'jumpBoost', valor: 0.08 }
        ];
        
        // Seleciona 3 powerups aleatórios
        const powerupsEscolhidos = [];
        const indicesUsados = new Set();
        while (powerupsEscolhidos.length < 3 && indicesUsados.size < powerupsDisponiveis.length) {
            const index = Math.floor(Math.random() * powerupsDisponiveis.length);
            if (!indicesUsados.has(index)) {
                indicesUsados.add(index);
                powerupsEscolhidos.push(powerupsDisponiveis[index]);
            }
        }
        
        // Armazena os powerups escolhidos temporariamente
        this._powerupsEscolhidos = powerupsEscolhidos;
        
        // Cria o HTML do menu de powerups
        const powerupHTML = `
            <div id="powerup-menu" style="position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); 
                background: rgba(0, 0, 0, 0.95); padding: 30px; border-radius: 15px; z-index: 2000; 
                border: 3px solid #ff6b6b; min-width: 600px;">
                <h2 style="text-align: center; color: #ff6b6b; margin-bottom: 20px;">🎁 Escolha um Powerup!</h2>
                <p style="text-align: center; margin-bottom: 20px; color: #fff;">💰 Moedas: ${this.moedas}</p>
                <div style="display: flex; gap: 20px; justify-content: center;">
                    ${powerupsEscolhidos.map((powerup, index) => `
                        <div id="powerup-card-${index}" style="background: rgba(255, 107, 107, 0.2); 
                            padding: 20px; border-radius: 10px; border: 2px solid #ff6b6b; cursor: pointer;
                            transition: all 0.3s; text-align: center; min-width: 150px;"
                            onmouseover="this.style.transform='scale(1.1)'; this.style.background='rgba(255, 107, 107, 0.4)'"
                            onmouseout="this.style.transform='scale(1)'; this.style.background='rgba(255, 107, 107, 0.2)'"
                            onclick="game.comprarPowerupPorIndex(${index})">
                            <div style="font-size: 2rem; margin-bottom: 10px;">${powerup.nome.split(' ')[0]}</div>
                            <div style="font-weight: bold; color: #fff; margin-bottom: 5px;">${powerup.nome.substring(powerup.nome.indexOf(' ') + 1)}</div>
                            <div style="color: #ccc; font-size: 0.9rem; margin-bottom: 10px;">${powerup.desc}</div>
                            <div style="color: #ffd700; font-weight: bold;">💰 ${powerup.custo}</div>
                        </div>
                    `).join('')}
                </div>
                <button onclick="game.pularPowerups()" style="margin-top: 20px; padding: 10px 20px; 
                    background: #666; color: #fff; border: none; border-radius: 5px; cursor: pointer; 
                    display: block; margin-left: auto; margin-right: auto;">
                    Pular (sem comprar)
                </button>
            </div>
        `;
        
        document.body.insertAdjacentHTML('beforeend', powerupHTML);
    }
    
    comprarPowerupPorIndex(index) {
        const powerup = this._powerupsEscolhidos[index];
        if (!powerup) return;
        this.comprarPowerup(index, powerup);
    }
    
    comprarPowerup(index, powerup) {
        if (this.moedas >= powerup.custo) {
            this.moedas -= powerup.custo;
            
            // Aplica o powerup
            if (powerup.tipo === 'healthBoost') {
                this.player.maxHealth += powerup.valor;
                this.player.health += powerup.valor;
            } else {
                this.player.powerups[powerup.tipo] += powerup.valor;
            }
            
            this.atualizarHUD();
            this.fecharPowerups();
            mostrarMensagem(`✨ Powerup adquirido: ${powerup.nome}!`);
        } else {
            mostrarMensagem('💰 Você não tem moedas suficientes!');
        }
    }
    
    pularPowerups() {
        this.fecharPowerups();
    }
    
    fecharPowerups() {
        const menu = document.getElementById('powerup-menu');
        if (menu) {
            menu.remove();
        }
        
        // Continua para o próximo nível
        this.criarNivel();
        this.player.x = 100;
        this.player.y = 400;
        this.player.vx = 0;
        this.player.vy = 0;
        this.player.health = this.player.maxHealth;
        this.atualizarHUD();
        this.salvarProgresso();
        this._isAdvancingLevel = false;
    }

    atualizarHUD() {
        document.getElementById('health-fill').style.width = 
            (this.player.health / this.player.maxHealth * 100) + '%';
        document.getElementById('moedas-count').textContent = this.moedas;
        document.getElementById('pontos-count').textContent = this.pontos;
        document.getElementById('nivel-count').textContent = this.nivel;
    }

    salvarProgresso() {
        // Obtém o nome do jogador da variável global (definida em menu.js)
        const nomeJogador = typeof window !== 'undefined' && window.nomeJogador ? window.nomeJogador : '';
        if (!nomeJogador) {
            console.log('Nome do jogador não encontrado, salvamento cancelado');
            return;
        }
        
        // Carrega todos os saves existentes
        const saves = this.carregarTodosSaves();
        
        // Salva o progresso atual com o nome como chave
        saves[nomeJogador] = {
            nivel: this.nivel,
            pontos: this.pontos,
            moedas: this.moedas,
            checkpoint: this.checkpoint,
            dataSalvamento: new Date().toISOString()
        };
        
        // Salva tudo de volta no localStorage
        localStorage.setItem('clawsAndAshesSaves', JSON.stringify(saves));
        
        // Tenta salvar via PHP (apenas para demonstração)
        fetch('salvarproguesso.php', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: new URLSearchParams({
                nome: nomeJogador,
                nivel: this.nivel,
                pontuacao: this.pontos,
                moedas: this.moedas,
                checkpoint_x: this.checkpoint.x,
                checkpoint_y: this.checkpoint.y
            }).toString()
        })
        .then(r => r.json())
        .then(data => {
            console.log('PHP respondeu:', data);
        })
        .catch(err => {
            console.log('PHP não disponível, usando localStorage');
        });
    }

    carregarTodosSaves() {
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

    carregarProgressoPorNome(nomeJogador) {
        if (!nomeJogador) {
            console.log('Nome do jogador não fornecido');
            return;
        }
        
        const saves = this.carregarTodosSaves();
        const progresso = saves[nomeJogador];
        
        if (progresso) {
            this.nivel = progresso.nivel || 1;
            this.pontos = progresso.pontos || 0;
            this.moedas = progresso.moedas || 0;
            this.checkpoint = progresso.checkpoint || {x: 100, y: 400};
            console.log(`Progresso carregado para "${nomeJogador}"`);
        } else {
            console.log(`Nenhum progresso encontrado para "${nomeJogador}", iniciando novo jogo`);
            // Valores padrão já estão definidos no init()
        }
    }

    // Mantém compatibilidade com código antigo (deprecated)
    carregarProgressoLocal() {
        // Tenta usar o nome do jogador se disponível
        const nomeJogador = window.nomeJogador || '';
        if (nomeJogador) {
            this.carregarProgressoPorNome(nomeJogador);
        } else {
            // Fallback para sistema antigo
            const salvo = localStorage.getItem('clawsAndAshesProgress');
            if (salvo) {
                const progresso = JSON.parse(salvo);
                this.nivel = progresso.nivel || 1;
                this.pontos = progresso.pontos || 0;
                this.moedas = progresso.moedas || 0;
                this.checkpoint = progresso.checkpoint || {x: 100, y: 400};
            }
        }
    }

    draw() {
        // Limpa canvas
        ctx.fillStyle = '#1a1a2e';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Cenário de fundo
        this.drawBackground();

        // Plataformas
        this.platforms.forEach(p => p.draw(ctx));

        // Moedas
        this.coins.forEach(c => c.draw(ctx));

        // Inimigos
        this.enemies.forEach(e => e.draw(ctx));

        // Jogador
        this.player.draw(ctx);
    }

    drawBackground() {
        const scenarioType = this.nivel % 4;
        
        if (scenarioType === 1) {
            // Cenário 1: Noite pós-guerra (original)
            const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
            gradient.addColorStop(0, '#2a1a2e');
            gradient.addColorStop(1, '#1a1a2e');
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Destroços e ruínas
            ctx.fillStyle = 'rgba(100, 100, 100, 0.3)';
            ctx.fillRect(50, 250, 80, 300);
            ctx.fillRect(300, 200, 100, 350);
            ctx.fillRect(700, 180, 120, 370);
            
            // Janelas quebradas
            ctx.fillStyle = 'rgba(255, 100, 100, 0.2)';
            for (let i = 0; i < 3; i++) {
                ctx.fillRect(60 + i * 20, 270 + i * 40, 15, 20);
                ctx.fillRect(720 + i * 25, 200 + i * 50, 18, 25);
            }

            // Fumaça/névoa
            ctx.fillStyle = 'rgba(150, 150, 150, 0.1)';
            ctx.fillRect(0, 100, canvas.width, 150);

            // Crateras no chão
            ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
            ctx.beginPath();
                ctx.ellipse(250, 540, 60, 20, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
                ctx.ellipse(600, 540, 80, 25, 0, 0, Math.PI * 2);
            ctx.fill();
            
        } else if (scenarioType === 2) {
            // Cenário 2: Dia ensolarado
            const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
            gradient.addColorStop(0, '#87CEEB');
            gradient.addColorStop(1, '#E0F6FF');
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Sol
            ctx.fillStyle = '#FFD700';
            ctx.beginPath();
                ctx.arc(150, 100, 50, 0, Math.PI * 2);
            ctx.fill();
            
            // Raios de sol
            ctx.fillStyle = 'rgba(255, 215, 0, 0.3)';
            for (let i = 0; i < 8; i++) {
                ctx.save();
                ctx.translate(150, 100);
                ctx.rotate((Math.PI / 4) * i + this.animFrame * 0.01);
                ctx.fillRect(-5, -80, 10, 60);
                ctx.restore();
            }

            // Nuvens
            ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
            this.drawCloud(250, 80, 60);
            this.drawCloud(500, 120, 80);
            this.drawCloud(750, 90, 70);

            // Grama
            ctx.fillStyle = '#90EE90';
            ctx.fillRect(0, 540, canvas.width, 20);
            
            // Flores
            for (let i = 0; i < 15; i++) {
                const x = i * 70 + 20;
                ctx.fillStyle = ['#FF69B4', '#FFD700', '#FF6347'][i % 3];
                ctx.beginPath();
                    ctx.arc(x, 545, 5, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#228B22';
                ctx.fillRect(x - 1, 545, 2, 15);
            }

            // Árvores ao fundo
            ctx.fillStyle = 'rgba(139, 69, 19, 0.5)';
            ctx.fillRect(100, 350, 30, 200);
            ctx.fillRect(800, 380, 35, 170);
            ctx.fillStyle = 'rgba(34, 139, 34, 0.5)';
            ctx.beginPath();
                ctx.arc(115, 340, 50, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
                ctx.arc(817, 370, 55, 0, Math.PI * 2);
            ctx.fill();
            
        } else if (scenarioType === 3) {
            // Cenário 3: Tarde/Pôr do sol
            const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
            gradient.addColorStop(0, '#FF6B35');
            gradient.addColorStop(0.5, '#FF8C42');
            gradient.addColorStop(1, '#FFA500');
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Sol no horizonte
            ctx.fillStyle = '#FF4500';
            ctx.beginPath();
                ctx.arc(500, 400, 80, 0, Math.PI);
            ctx.fill();

            // Silhuetas de prédios
            ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
            ctx.fillRect(50, 300, 100, 250);
            ctx.fillRect(200, 250, 80, 300);
            ctx.fillRect(350, 280, 120, 270);
            ctx.fillRect(550, 270, 90, 280);
            ctx.fillRect(700, 320, 110, 230);
            ctx.fillRect(850, 290, 100, 260);

            // Janelas iluminadas
            ctx.fillStyle = '#FFFF00';
            for (let building = 0; building < 6; building++) {
                const bx = [50, 200, 350, 550, 700, 850][building];
                const by = [300, 250, 280, 270, 320, 290][building];
                for (let i = 0; i < 4; i++) {
                    for (let j = 0; j < 3; j++) {
                        if (Math.random() > 0.3) {
                            ctx.fillRect(bx + 10 + j * 25, by + 20 + i * 40, 15, 20);
                        }
                    }
                }
            }

            // Nuvens alaranjadas
            ctx.fillStyle = 'rgba(255, 140, 0, 0.4)';
            this.drawCloud(200, 100, 70);
            this.drawCloud(600, 80, 90);
            this.drawCloud(850, 120, 60);
            
        } else {
            // Cenário 4: Chuva
            const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
            gradient.addColorStop(0, '#4A5568');
            gradient.addColorStop(1, '#2D3748');
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Nuvens escuras
            ctx.fillStyle = 'rgba(100, 100, 120, 0.6)';
            this.drawCloud(150, 60, 100);
            this.drawCloud(400, 80, 120);
            this.drawCloud(700, 70, 110);
            this.drawCloud(900, 90, 90);

            // Relâmpagos ocasionais
            if (Math.random() > 0.97) {
                ctx.strokeStyle = '#FFFFFF';
                ctx.lineWidth = 3;
                const lx = Math.random() * canvas.width;
                ctx.beginPath();
                    ctx.moveTo(lx, 0);
                    ctx.lineTo(lx + 20, 100);
                    ctx.lineTo(lx - 10, 150);
                    ctx.lineTo(lx + 15, 250);
                ctx.stroke();
            }

            // Chuva
            ctx.strokeStyle = 'rgba(174, 194, 224, 0.5)';
            ctx.lineWidth = 1;
            for (let i = 0; i < 150; i++) {
                const x = (i * 15 + this.animFrame * 100) % canvas.width;
                const y = (i * 23 + this.animFrame * 300) % canvas.height;
                ctx.beginPath();
                    ctx.moveTo(x, y);
                    ctx.lineTo(x - 5, y + 20);
                ctx.stroke();
            }

            // Prédios escuros
            ctx.fillStyle = 'rgba(50, 50, 70, 0.7)';
            ctx.fillRect(80, 280, 90, 270);
            ctx.fillRect(250, 320, 110, 230);
            ctx.fillRect(450, 290, 100, 260);
            ctx.fillRect(650, 310, 95, 240);
            ctx.fillRect(820, 270, 120, 280);

            // Poças no chão
            ctx.fillStyle = 'rgba(100, 150, 200, 0.3)';
            ctx.beginPath();
                ctx.ellipse(200, 545, 50, 10, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
                ctx.ellipse(500, 545, 70, 12, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
                ctx.ellipse(750, 545, 60, 11, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        
        this.animFrame = (this.animFrame || 0) + 0.01;
    }
    
    drawCloud(x, y, size) {
        ctx.beginPath();
            ctx.arc(x, y, size * 0.5, 0, Math.PI * 2);
            ctx.arc(x + size * 0.4, y, size * 0.4, 0, Math.PI * 2);
            ctx.arc(x - size * 0.4, y, size * 0.4, 0, Math.PI * 2);
            ctx.arc(x + size * 0.2, y - size * 0.3, size * 0.35, 0, Math.PI * 2);
            ctx.arc(x - size * 0.2, y - size * 0.3, size * 0.35, 0, Math.PI * 2);
        ctx.fill();
    }
}

// ============ GAME LOOP ============

let game = new Game();

function gameLoop(currentTime) {
    const deltaTime = Math.min((currentTime - lastTime) / 1000, 0.1);
    lastTime = currentTime;

    if (gameState === 'playing') {
        game.update(deltaTime);
        game.draw();
    }

    animationId = requestAnimationFrame(gameLoop);
}

let gameState = 'menu'; // menu, playing, paused

// ============ ENTIDADES DO JOGO ============

class Entity {
    constructor(x, y, width, height) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.vx = 0;
        this.vy = 0;
        this.onGround = false;
        this.health = 100;
        this.maxHealth = 100;
        this.facing = 1; // 1 = direita, -1 = esquerda
        this.state = 'idle';
        this.animFrame = 0;
        this.animTimer = 0;
        this.invincible = false;
        this.invincibleTimer = 0;
    }

    update(deltaTime) {
        // Gravidade
        if (!this.onGround) {
            this.vy += GRAVITY * deltaTime;
        }

        // Movimento
        this.x += this.vx * deltaTime;
        this.y += this.vy * deltaTime;

        // Animação
        this.animTimer += deltaTime;
        if (this.animTimer > 0.1) {
            this.animFrame = (this.animFrame + 1) % 8;
            this.animTimer = 0;
        }

        // Invencibilidade
        if (this.invincible) {
            this.invincibleTimer -= deltaTime;
            if (this.invincibleTimer <= 0) {
                this.invincible = false;
            }
        }
    }

    takeDamage(amount) {
        if (this.invincible) return false;
        
        this.health -= amount;
        this.invincible = true;
        this.invincibleTimer = IFRAME_DURATION / 1000;
        
        if (this.health <= 0) {
            this.health = 0;
            this.state = 'dead';
        }
        return true;
    }

    draw(ctx) {
        // Efeito de piscar quando invencível (mais rápido e menos transparente)
        if (this.invincible && Math.floor(this.invincibleTimer * 20) % 2 === 0) {
            ctx.globalAlpha = 0.5;
        }

        ctx.save();
        ctx.translate(this.x + this.width/2, this.y + this.height/2);
        ctx.scale(this.facing, 1);
        ctx.translate(-(this.x + this.width/2), -(this.y + this.height/2));
        
        this.drawSprite(ctx);
        
        ctx.restore();
        
        ctx.globalAlpha = 1.0;

        // Barra de vida
        if (this.health < this.maxHealth) {
            ctx.fillStyle = '#333';
            ctx.fillRect(this.x, this.y - 10, this.width, 5);
            ctx.fillStyle = '#ff6b6b';
            ctx.fillRect(this.x, this.y - 10, this.width * (this.health / this.maxHealth), 5);
        }
    }

    drawSprite(ctx) {
        // Será sobrescrito pelas subclasses
    }
}

class Player extends Entity {
    constructor(x, y) {
        super(x, y, 48, 64);
        this.attacking = false;
        this.attackTimer = 0;
        this.canDoubleJump = true;
        this.hasDoubleJumped = false;
        this.attackDirection = 1; // Direção do ataque atual
        this.attackDamage = 20; // Dano base do ataque (reduzido para maior dificuldade)
        this.powerups = {
            damageBoost: 0, // Multiplicador de dano
            healthBoost: 0, // Aumento de vida máxima
            speedBoost: 0, // Aumento de velocidade
            jumpBoost: 0 // Aumento de força de pulo
        };
        // Aplica health boost se houver
        if (this.powerups.healthBoost > 0) {
            this.maxHealth += this.powerups.healthBoost;
            this.health = this.maxHealth;
        }
    }

    update(deltaTime) {
        super.update(deltaTime);

        // Ataque
        if (this.attacking) {
            this.attackTimer -= deltaTime;
            if (this.attackTimer <= 0) {
                this.attacking = false;
                this.state = 'idle';
            }
        }

        // Estado baseado no movimento
        if (!this.attacking) {
            if (!this.onGround) {
                this.state = 'jump';
            } else if (Math.abs(this.vx) > 10) {
                this.state = 'walk';
            } else {
                this.state = 'idle';
            }
        }

        // Reset double jump
        if (this.onGround) {
            this.hasDoubleJumped = false;
        }
    }

    attack(direction) {
        if (!this.attacking && this.state !== 'dead') {
            this.attacking = true;
            this.attackTimer = ATTACK_DURATION / 1000;
            this.state = 'attack';
            this.attackDirection = direction; // Direção do ataque
            this.facing = direction; // Atualiza a direção do personagem
            return true;
        }
        return false;
    }

    jump() {
        const jumpForce = JUMP_FORCE * (1 + this.powerups.jumpBoost);
        if (this.onGround) {
            this.vy = jumpForce;
            this.onGround = false;
            soundManager.playJumpSound();
        } else if (this.canDoubleJump && !this.hasDoubleJumped) {
            this.vy = jumpForce * 0.8;
            this.hasDoubleJumped = true;
            soundManager.playJumpSound();
        }
    }

    // Recuperar vida
    heal(amount) {
        this.health += amount;
        if (this.health > this.maxHealth) {
            this.health = this.maxHealth;
        }
    }

    drawSprite(ctx) {
        // Gato guerreiro mais detalhado
        // Corpo principal
        ctx.fillStyle = '#fdc90be6';
        ctx.fillRect(this.x + 10, this.y + 22, 28, 28);
        
        // Cabeça (mais arredondada)
        ctx.fillStyle = '#e1b103ff';
        ctx.beginPath();
            ctx.ellipse(this.x + 24, this.y + 14, 14, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Orelhas pontudas de gato
        ctx.fillStyle = '#ee9805ff';
        ctx.beginPath();
            ctx.moveTo(this.x + 14, this.y + 8);
            ctx.lineTo(this.x + 10, this.y + 2);
            ctx.lineTo(this.x + 18, this.y + 8);
        ctx.fill();
        
        ctx.beginPath();
            ctx.moveTo(this.x + 34, this.y + 8);
            ctx.lineTo(this.x + 30, this.y + 2);
            ctx.lineTo(this.x + 38, this.y + 8);
        ctx.fill();
        
        // Parte interna das orelhas
        ctx.fillStyle = '#cab0c5ff';
        ctx.beginPath();
            ctx.moveTo(this.x + 14, this.y + 6);
            ctx.lineTo(this.x + 12, this.y + 4);
            ctx.lineTo(this.x + 16, this.y + 7);
        ctx.fill();
        
        ctx.beginPath();
            ctx.moveTo(this.x + 34, this.y + 6);
            ctx.lineTo(this.x + 32, this.y + 4);
            ctx.lineTo(this.x + 36, this.y + 7);
        ctx.fill();
        
        // Focinho
        ctx.fillStyle = '#c2aab8ff';
        ctx.beginPath();
            ctx.ellipse(this.x + 24, this.y + 18, 8, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Nariz
        ctx.fillStyle = '#ff6b6b';
        ctx.beginPath();
            ctx.moveTo(this.x + 24, this.y + 16);
            ctx.lineTo(this.x + 22, this.y + 18);
            ctx.lineTo(this.x + 26, this.y + 18);
        ctx.fill();
        
        // Olhos
        ctx.fillStyle = '#fff';
        ctx.fillRect(this.x + 18, this.y + 12, 5, 5);
        ctx.fillRect(this.x + 26, this.y + 12, 5, 5);
        
        ctx.fillStyle = '#000';
        ctx.fillRect(this.x + 20, this.y + 13, 2, 3);
        ctx.fillRect(this.x + 28, this.y + 13, 2, 3);
        
        // Bigodes
        ctx.strokeStyle = '#fff7f7ff';
        ctx.lineWidth = 1;
        // Esquerda
        ctx.beginPath();
            ctx.moveTo(this.x + 16, this.y + 16);
            ctx.lineTo(this.x + 8, this.y + 15);
        ctx.stroke();
        ctx.beginPath();
            ctx.moveTo(this.x + 16, this.y + 18);
            ctx.lineTo(this.x + 8, this.y + 19);
        ctx.stroke();
        // Direita
        ctx.beginPath();
            ctx.moveTo(this.x + 32, this.y + 16);
            ctx.lineTo(this.x + 40, this.y + 15);
        ctx.stroke();
        ctx.beginPath();
            ctx.moveTo(this.x + 32, this.y + 18);
            ctx.lineTo(this.x + 40, this.y + 19);
        ctx.stroke();
        
        // Chapéu de guerreiro
        ctx.fillStyle = '#838383ff';
        ctx.fillRect(this.x + 10, this.y + 4, 28, 4);
        ctx.fillRect(this.x + 14, this.y, 20, 5);
        
        // Capa
        ctx.fillStyle = '#9aa4a1ff';
        ctx.fillRect(this.x + 6, this.y + 22, 4, 24);
        ctx.fillRect(this.x + 38, this.y + 22, 4, 24);
        
        // Pernas (mais felinas)
        ctx.fillStyle = '#f69a07ff';
        if (this.state === 'walk') {
            const offset = Math.sin(this.animFrame) * 3;
            // Perna esquerda
            ctx.fillRect(this.x + 14, this.y + 50, 7, 12 + offset);
            ctx.fillRect(this.x + 13, this.y + 60 + offset, 9, 4);
            // Perna direita
            ctx.fillRect(this.x + 27, this.y + 50, 7, 12 - offset);
            ctx.fillRect(this.x + 26, this.y + 60 - offset, 9, 4);
        } else {
            ctx.fillRect(this.x + 14, this.y + 50, 7, 12);
            ctx.fillRect(this.x + 13, this.y + 60, 9, 4);
            ctx.fillRect(this.x + 27, this.y + 50, 7, 12);
            ctx.fillRect(this.x + 26, this.y + 60, 9, 4);
        }
        
        // Cauda - gira de acordo com a direção
        ctx.fillStyle = '#eea508ff';
        const tailBaseX = this.x + (this.facing > 0 ? 2 : 46); // Base da cauda na direção correta
        const tailCurve = Math.sin(this.animFrame * 0.5) * 5;
        ctx.beginPath();
            ctx.moveTo(tailBaseX, this.y + 35);
            ctx.quadraticCurveTo(tailBaseX - this.facing * 15, this.y + 25 + tailCurve, tailBaseX - this.facing * 10, this.y + 15);
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#ebaa05ff';
        ctx.stroke();
        
        // Espada de peixe - usa attackDirection para determinar lado
        if (this.attacking) {
            const attackDir = this.attackDirection || this.facing;
            // Cabo da espada
            ctx.fillStyle = '#000000ff';
            const handleX = attackDir > 0 ? this.x + 38 : this.x + 10;
            ctx.fillRect(handleX - attackDir * 5, this.y + 28, 10, 4);
            
            // Lâmina (peixe) - usa attackDirection
            ctx.fillStyle = '#4fc3f7';
            const bladeX = attackDir > 0 ? this.x + 43 : this.x - 18;
            
            // Corpo do peixe
            ctx.beginPath();
            if (attackDir > 0) {
                ctx.ellipse(bladeX + 10, this.y + 30, 15, 6, 0, 0, Math.PI * 2);
            } else {
                ctx.ellipse(bladeX - 10, this.y + 30, 15, 6, 0, 0, Math.PI * 2);
            }
            ctx.fill();
            
            // Cabeça do peixe
            ctx.beginPath();
            if (attackDir > 0) {
                ctx.moveTo(bladeX + 23, this.y + 30);
                ctx.lineTo(bladeX + 28, this.y + 27);
                ctx.lineTo(bladeX + 28, this.y + 33);
            } else {
                ctx.moveTo(bladeX - 23, this.y + 30);
                ctx.lineTo(bladeX - 28, this.y + 27);
                ctx.lineTo(bladeX - 28, this.y + 33);
            }
            ctx.fill();
            
            // Cauda do peixe
            ctx.fillStyle = '#29b6f6';
            ctx.beginPath();
            if (attackDir > 0) {
                ctx.moveTo(bladeX - 5, this.y + 30);
                ctx.lineTo(bladeX - 10, this.y + 25);
                ctx.lineTo(bladeX - 10, this.y + 35);
            } else {
                ctx.moveTo(bladeX + 5, this.y + 30);
                ctx.lineTo(bladeX + 10, this.y + 25);
                ctx.lineTo(bladeX + 10, this.y + 35);
            }
            ctx.fill();
            
            // Olho do peixe
            ctx.fillStyle = '#000';
            if (attackDir > 0) {
                ctx.fillRect(bladeX + 20, this.y + 29, 2, 2);
            } else {
                ctx.fillRect(bladeX - 22, this.y + 29, 2, 2);
            }
            
            // Escamas
            ctx.fillStyle = '#81d4fa';
            for (let i = 0; i < 3; i++) {
                ctx.beginPath();
                if (attackDir > 0) {
                    ctx.arc(bladeX + (8 + i * 5), this.y + 30, 2, 0, Math.PI * 2);
                } else {
                    ctx.arc(bladeX - (8 + i * 5), this.y + 30, 2, 0, Math.PI * 2);
                }
                ctx.fill();
            }
        }
    }

    getAttackHitbox() {
        if (!this.attacking) return null;
        
        const attackDir = this.attackDirection || this.facing;
        const offsetX = attackDir > 0 ? this.width : -45;
        return {
            x: this.x + offsetX,
            y: this.y + 15,
            width: 45,
            height: 30
        };
    }
    
    getAttackDamage() {
        return this.attackDamage * (1 + this.powerups.damageBoost);
    }
}

class Enemy extends Entity {
    constructor(x, y, type = 'basic', isBoss = false) {
        super(x, y, 48, 56);
        this.type = type;
        this.isBoss = isBoss;
        this.patrolLeft = x - 100;
        this.patrolRight = x + 100;
        this.moveDirection = 1;
        this.attackCooldown = 0;
        
        // Tipos de inimigo - vida aumentada para maior dificuldade
        switch(type) {
            case 'tank':
                this.maxHealth = isBoss ? 800 : 150; // Boss muito mais difícil
                this.health = isBoss ? 800 : 150;
                this.damage = isBoss ? 15 : 8;
                this.moveSpeed = 50;
                break;
            case 'fast':
                this.maxHealth = isBoss ? 600 : 80; // Boss muito mais difícil
                this.health = isBoss ? 600 : 80;
                this.damage = isBoss ? 12 : 5;
                this.moveSpeed = isBoss ? 120 : 150;
                break;
            default: // basic
                this.maxHealth = isBoss ? 1000 : 100; // Boss muito mais difícil, inimigos normais com mais vida
                this.health = isBoss ? 1000 : 100;
                this.damage = isBoss ? 18 : 7;
                this.moveSpeed = isBoss ? 70 : 80;
        }
    }

    update(deltaTime, player) {
        super.update(deltaTime);

        if (this.state === 'dead') {
            this.vy = 0;
            return;
        }

        // IA melhorada: patrulha e perseguição com pulo
        const distToPlayer = Math.abs(player.x - this.x);
        const distY = player.y - this.y;
        
        if (distToPlayer < 300 && player.state !== 'dead') {
            // Persegue o jogador
            this.moveDirection = player.x > this.x ? 1 : -1;
            
            // Tenta pular se o jogador estiver acima e relativamente perto
            if (distY < -30 && distToPlayer < 150 && this.onGround && Math.random() > 0.98) {
                this.vy = JUMP_FORCE * 0.9; // Pula para tentar alcançar o jogador
                this.onGround = false;
            }
            
            // Ataca se perto
            if (distToPlayer < 60) {
                this.attackCooldown -= deltaTime;
                if (this.attackCooldown <= 0) {
                    this.state = 'attack';
                    this.attackCooldown = 1.5;
                }
            }
        } else {
            // Patrulha
            if (this.x <= this.patrolLeft) this.moveDirection = 1;
            if (this.x >= this.patrolRight) this.moveDirection = -1;
        }

        this.facing = this.moveDirection;
        this.vx = this.moveSpeed * this.moveDirection;
    }

    drawSprite(ctx) {
        // Cachorro inimigo (maior se for boss)
        const scale = this.isBoss ? 1.5 : 1;
        const color = this.isBoss ? '#ff0000' :
                     this.type === 'tank' ? '#795548' : 
                     this.type === 'fast' ? '#9e9e9e' : '#a1887f';
        
        ctx.save();
        ctx.translate(this.x + this.width/2, this.y + this.height/2);
        ctx.scale(scale, scale);
        ctx.translate(-(this.x + this.width/2), -(this.y + this.height/2));
        
        ctx.fillStyle = color;
        
        // Corpo
        ctx.fillRect(this.x + 8, this.y + 20, 32, 26);
        
        // Cabeça
        ctx.fillRect(this.x + 10, this.y + 8, 28, 18);
        
        // Orelhas caídas
        ctx.fillRect(this.x + 6, this.y + 10, 8, 12);
        ctx.fillRect(this.x + 34, this.y + 10, 8, 12);
        
        // Focinho
        ctx.fillStyle = '#8d6e63';
        ctx.fillRect(this.x + 16, this.y + 16, 16, 10);
        
        // Pernas
        ctx.fillStyle = color;
        ctx.fillRect(this.x + 10, this.y + 46, 8, 10);
        ctx.fillRect(this.x + 22, this.y + 46, 8, 10);
        ctx.fillRect(this.x + 30, this.y + 46, 8, 10);
        
        // Olhos vermelhos
        ctx.fillStyle = '#f44336';
        ctx.fillRect(this.x + 18, this.y + 12, 4, 4);
        ctx.fillRect(this.x + 26, this.y + 12, 4, 4);
        
        // Efeito especial de boss
        if (this.isBoss) {
            ctx.strokeStyle = '#ff0000';
            ctx.lineWidth = 3;
            ctx.strokeRect(this.x - 5, this.y - 5, this.width + 10, this.height + 10);
        }
        
        ctx.restore();
    }
}

class Platform {
    constructor(x, y, width, height, type = 'normal') {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.type = type;
    }

    draw(ctx) {
        if (this.type === 'normal') {
            ctx.fillStyle = '#424242';
            ctx.fillRect(this.x, this.y, this.width, this.height);
            ctx.fillStyle = '#616161';
            ctx.fillRect(this.x, this.y, this.width, 3);
        }
    }
}

class Coin {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 20;
        this.height = 20;
        this.collected = false;
        this.animFrame = 0;
        this.healAmount = 10; // Quantidade de vida que a moeda recupera
    }

    update(deltaTime) {
        this.animFrame += deltaTime * 5;
    }

    draw(ctx) {
        if (this.collected) return;
        
        ctx.save();
        ctx.translate(this.x + 10, this.y + 10);
        ctx.rotate(this.animFrame);
        
        ctx.fillStyle = '#ffd700';
        ctx.beginPath();
            ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#ffed4e';
        ctx.beginPath();
            ctx.arc(-2, -2, 4, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    }

    // Coletar moeda e recuperar vida do jogador
    collect(player) {
        if (!this.collected) {
            this.collected = true;
            player.heal(this.healAmount);
            return true;
        }
        return false;
    }
}