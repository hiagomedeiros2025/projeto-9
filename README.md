# 🐱 Claws and Ashes ⚔️

<div align="center">

![GitHub](https://img.shields.io/badge/Version-1.0-blue)
![License](https://img.shields.io/badge/License-MIT-green)
![Status](https://img.shields.io/badge/Status-Completo-success)

**Um jogo de plataforma 2D épico onde você controla um gato guerreiro em uma jornada cheia de ação!**

[🎮 Jogar](#-como-jogar) • [⚙️ Instalação](#-instalação) • [🎯 Funcionalidades](#-funcionalidades) • [📋 Controles](#-controles)

</div>

---

## 📖 Sobre o Jogo

**Claws and Ashes** é um jogo de plataforma 2D desenvolvido em JavaScript puro, onde você assume o papel de um gato guerreiro corajoso que precisa derrotar hordas de cachorros inimigos através de níveis desafiadores. Colete moedas, melhore seus poderes e suba no ranking!

### 🎨 Características Principais

- ✨ **4 Cenários Únicos**: Noite pós-guerra, Dia ensolarado, Pôr do sol urbano e Tempestade
- 🎵 **Sistema de Áudio Completo**: Sons procedurais gerados com Web Audio API
- 💾 **Sistema de Salvamento**: Progresso salvo automaticamente e por nome de jogador
- 🏆 **Sistema de Ranking**: Compita com outros jogadores e veja quem tem mais pontos
- ⚡ **Powerups Incrementais**: Melhore seu personagem após cada nível
- 🎮 **Física Realista**: Sistema de colisão e física de plataformas refinado

---

## 🚀 Instalação

### Pré-requisitos

- Um servidor web local (XAMPP, WAMP, ou similar)
- Navegador moderno (Chrome, Firefox, Edge)

### Passos para Instalação

1. **Clone o repositório**
   ```bash
   git clone https://github.com/seu-usuario/claws-and-ashes.git
   cd claws-and-ashes
   ```

2. **Configure o servidor**
   - Coloque os arquivos na pasta `htdocs` do XAMPP (ou equivalente)
   - Certifique-se de que o PHP está habilitado

3. **Configure permissões**
   - Certifique-se de que o arquivo `progresso_salvo.json` tem permissão de escrita

4. **Acesse o jogo**
   ```
   http://localhost/jogo/index.html
   ```

---

## 🎮 Como Jogar

### Início Rápido

1. Abra o jogo no navegador
2. Visualize o ranking inicial
3. Digite seu nome (máximo 20 caracteres)
4. Clique em **JOGAR** e divirta-se!

### Objetivo do Jogo

- ✅ Derrote todos os inimigos em cada nível
- 💰 Colete moedas para aumentar sua pontuação
- 🎁 Escolha powerups após completar cada nível
- 📈 Avance o máximo de níveis possível
- 🏆 Consiga a maior pontuação no ranking

---

## 🎯 Controles

| Ação | Tecla |
|------|-------|
| **Mover Esquerda** | `←` ou `A` |
| **Mover Direita** | `→` ou `D` |
| **Pular** | `↑` ou `Espaço` |
| **Pulo Duplo** | Pressione `Espaço` novamente no ar |
| **Atacar Direita** | `X` |
| **Atacar Esquerda** | `Z` |
| **Avançar Nível** | `C` |
| **Pausar** | `P` ou `ESC` |

### 💡 Dicas de Jogo

- 🚪 **Teleporte**: Sair da tela pela esquerda ou direita te leva para o outro lado
- 🎯 **Atravessar Plataformas**: Pule por baixo para atravessar plataformas
- ⚔️ **Ataques Direcionais**: Use X para atacar direita e Z para esquerda
- 💎 **Moedas Curam**: Cada moeda coletada recupera 10 de vida
- 🛡️ **Invencibilidade**: Após tomar dano, você fica invencível por 0.5 segundos

---

## 📋 Funcionalidades Detalhadas

### 🎮 Sistema de Jogo

#### **Sistema de Física**
- Gravidade realista (1800 px/s²)
- Força de pulo configurável (-600 px/s)
- Velocidade de movimento base (200 px/s)
- Sistema de colisão preciso com plataformas

#### **Sistema de Níveis**
- Níveis infinitos com dificuldade progressiva
- 5 layouts diferentes de plataforma que se alternam
- Boss a cada 5 níveis com muito mais vida e dano
- 4 cenários visuais únicos que se alternam

#### **Sistema de Inimigos**
- **Básico**: 100 HP, velocidade média, dano moderado
- **Rápido**: 80 HP, velocidade alta, dano baixo
- **Tanque**: 150 HP, velocidade baixa, dano alto
- **Boss**: 800-1000 HP, muito mais forte que inimigos normais

#### **Sistema de Powerups**
Após completar cada nível, escolha entre 3 powerups aleatórios:

- ⚔️ **Ataque**: +3%, +5% ou +8% de dano
- ❤️ **Vida**: +5, +10 ou +15 de vida máxima
- ⚡ **Velocidade**: +3%, +5% ou +8% de velocidade de movimento
- 🦘 **Pulo**: +3%, +5% ou +8% de força de pulo

### 💾 Sistema de Salvamento

#### **LocalStorage**
- Salvamento automático a cada 30 segundos
- Salvamento ao avançar de nível
- Múltiplos saves por nome de jogador
- Compatível com navegadores modernos

#### **PHP Backend**
- Salvamento em arquivo JSON (`progresso_salvo.json`)
- API RESTful simples
- Suporte a CORS para desenvolvimento local

### 🏆 Sistema de Ranking

- Ordenação por pontuação (decrescente)
- Em caso de empate, ordena por nível
- Exibe top 3 com medalhas especiais 🥇🥈🥉
- Mostra data do último salvamento

### 🎵 Sistema de Áudio

Sons procedurais gerados com Web Audio API:

- 🔊 **Sons de Ação**:
  - Ataque, pulo, coleta de moeda
  - Morte do jogador e inimigos
  - Dano recebido

- 🎶 **Sons Ambiente**:
  - **Noite**: Vento suave
  - **Dia**: Pássaros cantando
  - **Pôr do Sol**: Tráfego urbano e buzinas
  - **Chuva**: Som de chuva contínuo

### 🎨 Sistema Visual

#### **Cenários**

1. **🌙 Noite Pós-Guerra** (Nível 1, 5, 9...)
   - Céu escuro com gradiente roxo
   - Ruínas e destroços
   - Janelas quebradas iluminadas
   - Crateras no chão

2. **☀️ Dia Ensolarado** (Nível 2, 6, 10...)
   - Céu azul claro
   - Sol brilhante com raios
   - Nuvens brancas
   - Grama e flores
   - Árvores ao fundo

3. **🌅 Pôr do Sol Urbano** (Nível 3, 7, 11...)
   - Céu alaranjado com gradiente
   - Sol no horizonte
   - Silhuetas de prédios
   - Janelas iluminadas
   - Nuvens alaranjadas

4. **⛈️ Tempestade** (Nível 4, 8, 12...)
   - Céu cinza escuro
   - Nuvens tempestuosas
   - Relâmpagos ocasionais
   - Chuva animada
   - Poças no chão

---

## 📁 Estrutura de Arquivos

```
claws-and-ashes/
│
├── index.html          # Estrutura HTML principal
├── jogo.js            # Lógica principal do jogo
├── menu.js            # Sistema de menu e UI
├── style.css          # Estilos CSS
├── salvarproguesso.php # API PHP para salvamento
└── progresso_salvo.json # Arquivo de salvamento (gerado automaticamente)

```

---

## 🛠️ Tecnologias Utilizadas

- **Frontend**:
  - HTML5 Canvas
  - JavaScript (ES6+)
  - CSS3

- **Backend**:
  - PHP 7.4+
  - JSON para armazenamento

- **APIs**:
  - Web Audio API (sons procedurais)
  - Canvas API (renderização)
  - LocalStorage API (salvamento local)

---

## 🎯 Roadmap Futuro

- [ ] Sistema de multiplayer online
- [ ] Mais tipos de inimigos
- [ ] Sistema de armas diferentes
- [ ] Conquistas e badges
- [ ] Música de fundo adicional
- [ ] Mais cenários e níveis temáticos
- [ ] Sistema de skins para o personagem
- [ ] Modo história com cutscenes

---

## 🤝 Contribuindo

Contribuições são bem-vindas! Sinta-se à vontade para:

1. Fazer um Fork do projeto
2. Criar uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abrir um Pull Request

---

## 📝 Licença

Este projeto está sob a licença MIT. Veja o arquivo `LICENSE` para mais detalhes.

---

## 👨‍💻 Desenvolvedor

Desenvolvido com ❤️ usando JavaScript puro e muita dedicação!

---

## 📞 Suporte

Se encontrar algum bug ou tiver sugestões:

- 📧 Abra uma issue no GitHub
- 💬 Entre em contato através do repositório

---

<div align="center">

**Divirta-se jogando! 🎮🐱⚔️**

⭐ Se gostou do projeto, considere dar uma estrela!

</div>

