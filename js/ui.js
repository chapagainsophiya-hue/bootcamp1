class ChessUI {
  constructor() {
    this.engine = new ChessEngine();
    this.ai = new ChessAI(this.engine);
    this.selectedSquare = null;
    this.legalMovesForSelected = [];
    this.dragPiece = null;
    this.dragElement = null;
    this.flipped = false;
    this.gameMode = 'pvp';
    this.whiteTime = 600;
    this.blackTime = 600;
    this.timerInterval = null;
    this.timerEnabled = false;
    this.pendingPromotion = null;
    this.moveSound = null;
    this.captureSound = null;
    this.init();
  }

  init() {
    this.createBoard();
    this.bindEvents();
    this.updateStatus('White to move');
    this.render();
  }

  createBoard() {
    const boardEl = document.getElementById('chess-board');
    boardEl.innerHTML = '';

    const labelsLeft = document.getElementById('rank-labels');
    const labelsBottom = document.getElementById('file-labels');
    labelsLeft.innerHTML = '';
    labelsBottom.innerHTML = '';

    for (let r = 0; r < 8; r++) {
      const label = document.createElement('div');
      label.className = 'rank-label';
      label.textContent = 8 - r;
      labelsLeft.appendChild(label);
    }

    const files = 'abcdefgh';
    for (let f = 0; f < 8; f++) {
      const label = document.createElement('div');
      label.className = 'file-label';
      label.textContent = files[f];
      labelsBottom.appendChild(label);
    }

    for (let sq = 0; sq < 64; sq++) {
      const r = Math.floor(sq / 8);
      const f = sq % 8;
      const div = document.createElement('div');
      div.className = 'square ' + ((r + f) % 2 === 0 ? 'light' : 'dark');
      div.dataset.sq = sq;
      boardEl.appendChild(div);
    }
  }

  bindEvents() {
    const board = document.getElementById('chess-board');

    board.addEventListener('mousedown', (e) => {
      const sq = e.target.closest('.square');
      if (!sq || this.engine.gameOver) return;
      const sqIdx = parseInt(sq.dataset.sq);
      this.handleSquareClick(sqIdx);
    });

    board.addEventListener('contextmenu', (e) => e.preventDefault());

    document.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') this.undoMove();
      if (e.key === 'n' || e.key === 'N') this.newGame();
      if (e.key === 'f' || e.key === 'F') this.flipBoard();
    });

    document.getElementById('btn-new-game').addEventListener('click', () => this.newGame());
    document.getElementById('btn-undo').addEventListener('click', () => this.undoMove());
    document.getElementById('btn-flip').addEventListener('click', () => this.flipBoard());

    document.getElementById('game-mode').addEventListener('change', (e) => {
      this.gameMode = e.target.value;
      this.newGame();
    });

    document.getElementById('ai-difficulty').addEventListener('change', (e) => {
      this.ai.setDifficulty(e.target.value);
    });

    document.getElementById('ai-color').addEventListener('change', () => {
      this.newGame();
    });

    document.getElementById('timer-toggle').addEventListener('change', (e) => {
      this.timerEnabled = e.target.checked;
      this.newGame();
    });

    document.getElementById('timer-minutes').addEventListener('change', () => {
      if (this.timerEnabled) this.newGame();
    });

    document.getElementById('btn-flip-board').addEventListener('click', () => this.flipBoard());

    document.querySelectorAll('.promotion-choice').forEach(btn => {
      btn.addEventListener('click', () => {
        if (this.pendingPromotion) {
          const promotion = btn.dataset.piece;
          const move = { from: this.pendingPromotion.from, to: this.pendingPromotion.to, promotion };
          this.executeMove(move);
          this.pendingPromotion = null;
          document.getElementById('promotion-modal').classList.remove('active');
        }
      });
    });

    document.getElementById('game-over-overlay').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) {
        document.getElementById('game-over-overlay').classList.remove('active');
      }
    });
  }

  handleSquareClick(sq) {
    if (this.gameMode === 'ai') {
      const aiColor = document.getElementById('ai-color').value;
      if (this.engine.turn === aiColor) return;
    }

    const piece = this.engine.board[sq];

    if (this.selectedSquare !== null) {
      const legalMove = this.legalMovesForSelected.find(m => m.to === sq);

      if (legalMove) {
        if (legalMove.promotion && !legalMove.promotion) {
          this.pendingPromotion = legalMove;
          this.showPromotionDialog(this.engine.turn, legalMove);
          return;
        }

        const promoMoves = this.legalMovesForSelected.filter(m => m.from === this.selectedSquare && m.to === sq && m.promotion);
        if (promoMoves.length > 0) {
          this.pendingPromotion = { from: this.selectedSquare, to: sq };
          this.showPromotionDialog(this.engine.turn, { from: this.selectedSquare, to: sq });
          return;
        }

        this.executeMove(legalMove);
        return;
      }

      if (piece && piece.color === this.engine.turn) {
        this.selectedSquare = sq;
        this.legalMovesForSelected = this.engine.generateLegalMoves().filter(m => m.from === sq);
        this.render();
        return;
      }

      this.selectedSquare = null;
      this.legalMovesForSelected = [];
      this.render();
      return;
    }

    if (piece && piece.color === this.engine.turn) {
      this.selectedSquare = sq;
      this.legalMovesForSelected = this.engine.generateLegalMoves().filter(m => m.from === sq);
      this.render();
    }
  }

  executeMove(move) {
    const captured = this.engine.board[move.to];
    const piece = this.engine.board[move.from];
    const isPromotion = !!move.promotion;

    const success = this.engine.makeMove(move);

    if (success) {
      this.selectedSquare = null;
      this.legalMovesForSelected = [];

      this.playSound(captured || move.enPassant ? 'capture' : 'move');

      if (move.promotion) {
        this.playSound('promote');
      }

      if (this.timerEnabled) {
        this.startTimer();
      }

      this.render();
      this.updateStatus();

      if (this.gameMode === 'ai' && !this.engine.gameOver) {
        const aiColor = document.getElementById('ai-color').value;
        if (this.engine.turn === aiColor) {
          setTimeout(() => this.makeAIMove(), 300);
        }
      }
    }
  }

  makeAIMove() {
    if (this.engine.gameOver) return;

    document.getElementById('ai-thinking').style.display = 'block';

    setTimeout(() => {
      const depth = this.ai.maxDepth;
      const bestMove = this.ai.getBestMove(depth);

      if (bestMove) {
        this.executeMove(bestMove);
      }

      document.getElementById('ai-thinking').style.display = 'none';
    }, 50);
  }

  playSound(type) {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      gain.gain.value = 0.1;

      switch (type) {
        case 'move':
          osc.frequency.value = 440;
          osc.type = 'sine';
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
          osc.start(ctx.currentTime);
          osc.stop(ctx.currentTime + 0.1);
          break;
        case 'capture':
          osc.frequency.value = 300;
          osc.type = 'triangle';
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
          osc.start(ctx.currentTime);
          osc.stop(ctx.currentTime + 0.2);
          break;
        case 'check':
          osc.frequency.value = 800;
          osc.type = 'square';
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
          osc.start(ctx.currentTime);
          osc.stop(ctx.currentTime + 0.15);
          break;
        case 'promote':
          osc.frequency.value = 600;
          osc.type = 'sine';
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
          osc.start(ctx.currentTime);
          osc.stop(ctx.currentTime + 0.3);
          break;
        case 'gameover':
          osc.frequency.value = 200;
          osc.type = 'sawtooth';
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
          osc.start(ctx.currentTime);
          osc.stop(ctx.currentTime + 0.5);
          break;
      }
    } catch (e) {}
  }

  render() {
    const squares = document.querySelectorAll('.square');
    const lastMove = this.engine.moveHistory.length > 0
      ? this.engine.moveHistory[this.engine.moveHistory.length - 1].move
      : null;
    const kingSq = this.engine.findKing(this.engine.turn);
    const inCheck = this.engine.isInCheck(this.engine.turn);

    squares.forEach(sq => {
      const sqIdx = parseInt(sq.dataset.sq);
      const piece = this.engine.board[sqIdx];

      sq.classList.remove('selected', 'last-move', 'in-check', 'legal-move', 'legal-capture', 'animated-move');

      if (this.selectedSquare === sqIdx) sq.classList.add('selected');
      if (lastMove && (sqIdx === lastMove.from || sqIdx === lastMove.to)) sq.classList.add('last-move');
      if (inCheck && sqIdx === kingSq) sq.classList.add('in-check');

      if (this.selectedSquare !== null) {
        const isLegal = this.legalMovesForSelected.some(m => m.to === sqIdx);
        if (isLegal) {
          if (piece || this.legalMovesForSelected.some(m => m.to === sqIdx && m.enPassant)) {
            sq.classList.add('legal-capture');
          } else {
            sq.classList.add('legal-move');
          }
        }
      }

      sq.innerHTML = '';
      if (piece) {
        const span = document.createElement('span');
        span.className = 'piece';
        span.textContent = PIECES[piece.color[0].toUpperCase() + piece.type];
        sq.appendChild(span);
      }
    });

    this.renderCapturedPieces();
    this.renderMoveHistory();
    this.updateTimers();
  }

  renderCapturedPieces() {
    const whiteCaptures = document.getElementById('white-captures');
    const blackCaptures = document.getElementById('black-captures');

    whiteCaptures.innerHTML = this.engine.capturedPieces.white
      .sort((a, b) => PIECE_VALUES[b.type] - PIECE_VALUES[a.type])
      .map(p => `<span class="piece-icon">${PIECES[p.color[0].toUpperCase() + p.type]}</span>`)
      .join('');

    blackCaptures.innerHTML = this.engine.capturedPieces.black
      .sort((a, b) => PIECE_VALUES[b.type] - PIECE_VALUES[a.type])
      .map(p => `<span class="piece-icon">${PIECES[p.color[0].toUpperCase() + p.type]}</span>`)
      .join('');
  }

  renderMoveHistory() {
    const history = document.getElementById('move-history');
    let html = '';
    const moves = this.engine.moveHistory;

    for (let i = 0; i < moves.length; i += 2) {
      const moveNum = Math.floor(i / 2) + 1;
      const isCurrent = i === moves.length - 1 || i + 1 === moves.length - 1;
      html += `<div class="move-row">
        <span class="move-number">${moveNum}.</span>
        <span class="move-white ${i === moves.length - 1 ? 'move-current' : ''}">${moves[i].notation}</span>
        ${moves[i + 1] ? `<span class="move-black ${i + 1 === moves.length - 1 ? 'move-current' : ''}">${moves[i + 1].notation}</span>` : ''}
      </div>`;
    }

    history.innerHTML = html;
    history.scrollTop = history.scrollHeight;
  }

  updateStatus(msg) {
    const statusEl = document.getElementById('status-bar');

    if (this.engine.gameOver) {
      statusEl.textContent = this.engine.gameResult;
      statusEl.className = 'status-bar gameover';
      this.playSound('gameover');
      this.showGameOver();
      if (this.timerInterval) clearInterval(this.timerInterval);
      return;
    }

    if (msg) {
      statusEl.textContent = msg;
      statusEl.className = 'status-bar turn';
      return;
    }

    const turn = this.engine.turn === 'white' ? 'White' : 'Black';
    const check = this.engine.isInCheck(this.engine.turn) ? ' (Check!)' : '';
    statusEl.textContent = `${turn} to move${check}`;
    statusEl.className = this.engine.isInCheck(this.engine.turn) ? 'status-bar check' : 'status-bar turn';

    document.getElementById('white-player').classList.toggle('active', this.engine.turn === 'white');
    document.getElementById('black-player').classList.toggle('active', this.engine.turn === 'black');
  }

  showGameOver() {
    const overlay = document.getElementById('game-over-overlay');
    const title = document.getElementById('game-over-title');
    const result = document.getElementById('game-over-result');

    title.textContent = this.engine.gameResult.includes('wins') ? 'Game Over' : 'Draw';
    result.textContent = this.engine.gameResult;
    overlay.classList.add('active');
  }

  showPromotionDialog(color, move) {
    const modal = document.getElementById('promotion-modal');
    const choices = modal.querySelectorAll('.promotion-choice');
    choices.forEach(btn => {
      const piece = btn.dataset.piece;
      const pieceKey = color[0].toUpperCase() + piece;
      btn.textContent = PIECES[pieceKey];
    });
    modal.classList.add('active');
  }

  undoMove() {
    if (this.engine.moveHistory.length === 0) return;

    if (this.gameMode === 'ai') {
      if (this.engine.moveHistory.length < 2) return;
      this.undoSingle();
      this.undoSingle();
    } else {
      this.undoSingle();
    }

    this.render();
    this.updateStatus();
  }

  undoSingle() {
    if (this.engine.moveHistory.length === 0) return;

    const lastEntry = this.engine.moveHistory.pop();
    this.engine.undoMoveRaw(lastEntry.move);
    this.engine.turn = this.engine.turn === 'white' ? 'black' : 'white';
    if (this.engine.turn === 'black') this.engine.fullmoveNumber--;
    this.engine.gameOver = false;
    this.engine.gameResult = null;

    this.selectedSquare = null;
    this.legalMovesForSelected = [];

    document.getElementById('game-over-overlay').classList.remove('active');
  }

  flipBoard() {
    this.flipped = !this.flipped;
    const board = document.getElementById('chess-board');
    const labels = document.getElementById('rank-labels');

    if (this.flipped) {
      board.style.gridTemplateColumns = 'repeat(8, var(--sq-size))';
      board.style.gridTemplateRows = 'repeat(8, var(--sq-size))';
      const squares = Array.from(board.children);
      squares.reverse();
      squares.forEach(sq => board.appendChild(sq));

      labels.style.flexDirection = 'column-reverse';
    } else {
      this.createBoard();
      this.render();
      return;
    }
    this.render();
  }

  startTimer() {
    if (!this.timerEnabled) return;
    if (this.timerInterval) clearInterval(this.timerInterval);

    this.timerInterval = setInterval(() => {
      if (this.engine.turn === 'white') {
        this.whiteTime--;
      } else {
        this.blackTime--;
      }

      if (this.whiteTime <= 0 || this.blackTime <= 0) {
        clearInterval(this.timerInterval);
        this.engine.gameOver = true;
        if (this.whiteTime <= 0) {
          this.engine.gameResult = 'Black wins on time';
        } else {
          this.engine.gameResult = 'White wins on time';
        }
        this.updateStatus();
        this.render();
      }

      this.updateTimers();
    }, 1000);
  }

  updateTimers() {
    const wMin = Math.floor(this.whiteTime / 60);
    const wSec = this.whiteTime % 60;
    const bMin = Math.floor(this.blackTime / 60);
    const bSec = this.blackTime % 60;

    const wTimer = document.getElementById('white-timer');
    const bTimer = document.getElementById('black-timer');

    wTimer.textContent = `${wMin}:${wSec.toString().padStart(2, '0')}`;
    bTimer.textContent = `${bMin}:${bSec.toString().padStart(2, '0')}`;

    wTimer.classList.toggle('low-time', this.whiteTime <= 30);
    bTimer.classList.toggle('low-time', this.blackTime <= 30);
  }

  newGame() {
    if (this.timerInterval) clearInterval(this.timerInterval);

    const mins = parseInt(document.getElementById('timer-minutes').value) || 10;
    this.whiteTime = mins * 60;
    this.blackTime = mins * 60;
    this.timerEnabled = document.getElementById('timer-toggle').checked;

    this.engine.reset();
    this.selectedSquare = null;
    this.legalMovesForSelected = [];
    this.flipped = false;

    const board = document.getElementById('chess-board');
    board.innerHTML = '';
    this.createBoard();

    document.getElementById('game-over-overlay').classList.remove('active');

    this.render();
    this.updateStatus('White to move');
    this.updateTimers();

    if (this.gameMode === 'ai') {
      const aiColor = document.getElementById('ai-color').value;
      if (aiColor === 'white') {
        setTimeout(() => this.makeAIMove(), 500);
      }
    }
  }
}
