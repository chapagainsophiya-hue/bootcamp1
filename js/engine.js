const PIECES = {
  WK: '♔', WQ: '♕', WR: '♖', WB: '♗', WN: '♘', WP: '♙',
  BK: '♚', BQ: '♛', BR: '♜', BB: '♝', BN: '♞', BP: '♟'
};

const PIECE_VALUES = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000 };

const PST = {
  P: [
     0,  0,  0,  0,  0,  0,  0,  0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
     5,  5, 10, 25, 25, 10,  5,  5,
     0,  0,  0, 20, 20,  0,  0,  0,
     5, -5,-10,  0,  0,-10, -5,  5,
     5, 10, 10,-20,-20, 10, 10,  5,
     0,  0,  0,  0,  0,  0,  0,  0
  ],
  N: [
    -50,-40,-30,-30,-30,-30,-40,-50,
    -40,-20,  0,  0,  0,  0,-20,-40,
    -30,  0, 10, 15, 15, 10,  0,-30,
    -30,  5, 15, 20, 20, 15,  5,-30,
    -30,  0, 15, 20, 20, 15,  0,-30,
    -30,  5, 10, 15, 15, 10,  5,-30,
    -40,-20,  0,  5,  5,  0,-20,-40,
    -50,-40,-30,-30,-30,-30,-40,-50
  ],
  B: [
    -20,-10,-10,-10,-10,-10,-10,-20,
    -10,  0,  0,  0,  0,  0,  0,-10,
    -10,  0, 10, 10, 10, 10,  0,-10,
    -10,  5,  5, 10, 10,  5,  5,-10,
    -10,  0,  5, 10, 10,  5,  0,-10,
    -10, 10,  5, 10, 10,  5, 10,-10,
    -10,  5,  0,  0,  0,  0,  5,-10,
    -20,-10,-10,-10,-10,-10,-10,-20
  ],
  R: [
     0,  0,  0,  0,  0,  0,  0,  0,
     5, 10, 10, 10, 10, 10, 10,  5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
     0,  0,  0,  5,  5,  0,  0,  0
  ],
  Q: [
    -20,-10,-10, -5, -5,-10,-10,-20,
    -10,  0,  0,  0,  0,  0,  0,-10,
    -10,  0,  5,  5,  5,  5,  0,-10,
     -5,  0,  5,  5,  5,  5,  0, -5,
      0,  0,  5,  5,  5,  5,  0, -5,
    -10,  5,  5,  5,  5,  5,  0,-10,
    -10,  0,  5,  0,  0,  0,  0,-10,
    -20,-10,-10, -5, -5,-10,-10,-20
  ],
  K: [
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -20,-30,-30,-40,-40,-30,-30,-20,
    -10,-20,-20,-20,-20,-20,-20,-10,
     20, 20,  0,  0,  0,  0, 20, 20,
     20, 30, 10,  0,  0, 10, 30, 20
  ],
  k: [
    -50,-40,-30,-20,-20,-30,-40,-50,
    -30,-20,-10,  0,  0,-10,-20,-30,
    -30,-10, 20, 30, 30, 20,-10,-30,
    -30,-10, 30, 40, 40, 30,-10,-30,
    -30,-10, 30, 40, 40, 30,-10,-30,
    -30,-10, 20, 30, 30, 20,-10,-30,
    -30,-30,  0,  0,  0,  0,-30,-30,
    -50,-30,-30,-30,-30,-30,-30,-50
  ]
};

class ChessEngine {
  constructor() {
    this.reset();
  }

  reset() {
    this.board = this.createInitialBoard();
    this.turn = 'white';
    this.castlingRights = { wK: true, wQ: true, bK: true, bQ: true };
    this.enPassantTarget = null;
    this.halfmoveClock = 0;
    this.fullmoveNumber = 1;
    this.moveHistory = [];
    this.positionHistory = [];
    this.capturedPieces = { white: [], black: [] };
    this.gameOver = false;
    this.gameResult = null;
    this.savePosition();
  }

  createInitialBoard() {
    const board = Array(64).fill(null);
    const backRank = ['R','N','B','Q','K','B','N','R'];
    for (let i = 0; i < 8; i++) {
      board[i] = { type: backRank[i], color: 'black' };
      board[8 + i] = { type: 'P', color: 'black' };
      board[48 + i] = { type: 'P', color: 'white' };
      board[56 + i] = { type: backRank[i], color: 'white' };
    }
    return board;
  }

  getPiece(sq) { return this.board[sq]; }
  isWhite(piece) { return piece && piece.color === 'white'; }
  isBlack(piece) { return piece && piece.color === 'black'; }

  savePosition() {
    this.positionHistory.push(this.getBoardHash());
  }

  getBoardHash() {
    let h = '';
    for (let i = 0; i < 64; i++) {
      const p = this.board[i];
      h += p ? (p.color === 'white' ? p.type.toLowerCase() : p.type) : '.';
    }
    h += this.turn[0] + JSON.stringify(this.castlingRights) + (this.enPassantTarget || '-');
    return h;
  }

  toAlgebraic(sq) {
    const file = 'abcdefgh'[sq % 8];
    const rank = 8 - Math.floor(sq / 8);
    return file + rank;
  }

  fromAlgebraic(s) {
    const file = s.charCodeAt(0) - 97;
    const rank = 8 - parseInt(s[1]);
    return rank * 8 + file;
  }

  toIndex(rank, file) { return rank * 8 + file; }
  rank(sq) { return Math.floor(sq / 8); }
  file(sq) { return sq % 8; }

  isInBounds(r, f) { return r >= 0 && r < 8 && f >= 0 && f < 8; }

  findKing(color) {
    for (let i = 0; i < 64; i++) {
      const p = this.board[i];
      if (p && p.type === 'K' && p.color === color) return i;
    }
    return -1;
  }

  isSquareAttacked(sq, byColor) {
    const r = this.rank(sq), f = this.file(sq);
    const enemy = byColor;
    const dir = enemy === 'white' ? 1 : -1;

    if (this.isInBounds(r + dir, f - 1)) {
      const p = this.board[this.toIndex(r + dir, f - 1)];
      if (p && p.type === 'P' && p.color === enemy) return true;
    }
    if (this.isInBounds(r + dir, f + 1)) {
      const p = this.board[this.toIndex(r + dir, f + 1)];
      if (p && p.type === 'P' && p.color === enemy) return true;
    }

    const knightMoves = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
    for (const [dr, df] of knightMoves) {
      if (this.isInBounds(r + dr, f + df)) {
        const p = this.board[this.toIndex(r + dr, f + df)];
        if (p && p.type === 'N' && p.color === enemy) return true;
      }
    }

    const kingMoves = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
    for (const [dr, df] of kingMoves) {
      if (this.isInBounds(r + dr, f + df)) {
        const p = this.board[this.toIndex(r + dr, f + df)];
        if (p && p.type === 'K' && p.color === enemy) return true;
      }
    }

    const rookDirs = [[0,1],[0,-1],[1,0],[-1,0]];
    for (const [dr, df] of rookDirs) {
      let cr = r + dr, cf = f + df;
      while (this.isInBounds(cr, cf)) {
        const p = this.board[this.toIndex(cr, cf)];
        if (p) {
          if (p.color === enemy && (p.type === 'R' || p.type === 'Q')) return true;
          break;
        }
        cr += dr; cf += df;
      }
    }

    const bishopDirs = [[1,1],[1,-1],[-1,1],[-1,-1]];
    for (const [dr, df] of bishopDirs) {
      let cr = r + dr, cf = f + df;
      while (this.isInBounds(cr, cf)) {
        const p = this.board[this.toIndex(cr, cf)];
        if (p) {
          if (p.color === enemy && (p.type === 'B' || p.type === 'Q')) return true;
          break;
        }
        cr += dr; cf += df;
      }
    }

    return false;
  }

  isInCheck(color) {
    const kingSq = this.findKing(color);
    if (kingSq === -1) return false;
    const enemy = color === 'white' ? 'black' : 'white';
    return this.isSquareAttacked(kingSq, enemy);
  }

  generatePseudoLegalMoves(color) {
    const moves = [];
    const enemy = color === 'white' ? 'black' : 'white';
    const epTarget = this.enPassantTarget;

    for (let sq = 0; sq < 64; sq++) {
      const piece = this.board[sq];
      if (!piece || piece.color !== color) continue;

      const r = this.rank(sq), f = this.file(sq);

      switch (piece.type) {
        case 'P': {
          const dir = color === 'white' ? -1 : 1;
          const startRank = color === 'white' ? 6 : 1;
          const promoRank = color === 'white' ? 0 : 7;
          const nextR = r + dir;

          if (this.isInBounds(nextR, f)) {
            const targetSq = this.toIndex(nextR, f);
            if (!this.board[targetSq]) {
              if (nextR === promoRank) {
                ['Q','R','B','N'].forEach(promo => {
                  moves.push({ from: sq, to: targetSq, promotion: promo });
                });
              } else {
                moves.push({ from: sq, to: targetSq });
              }
              if (r === startRank) {
                const doubleSq = this.toIndex(r + 2 * dir, f);
                if (!this.board[doubleSq]) {
                  moves.push({ from: sq, to: doubleSq, doublePush: true });
                }
              }
            }
          }

          for (const df of [-1, 1]) {
            if (!this.isInBounds(nextR, f + df)) continue;
            const targetSq = this.toIndex(nextR, f + df);
            const target = this.board[targetSq];
            if (target && target.color === enemy) {
              if (nextR === promoRank) {
                ['Q','R','B','N'].forEach(promo => {
                  moves.push({ from: sq, to: targetSq, promotion: promo });
                });
              } else {
                moves.push({ from: sq, to: targetSq });
              }
            }
            if (epTarget === targetSq) {
              moves.push({ from: sq, to: targetSq, enPassant: true });
            }
          }
          break;
        }

        case 'N': {
          const offsets = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
          for (const [dr, df] of offsets) {
            const nr = r + dr, nf = f + df;
            if (!this.isInBounds(nr, nf)) continue;
            const targetSq = this.toIndex(nr, nf);
            const target = this.board[targetSq];
            if (!target || target.color === enemy) {
              moves.push({ from: sq, to: targetSq });
            }
          }
          break;
        }

        case 'B': {
          const dirs = [[1,1],[1,-1],[-1,1],[-1,-1]];
          for (const [dr, df] of dirs) {
            let nr = r + dr, nf = f + df;
            while (this.isInBounds(nr, nf)) {
              const targetSq = this.toIndex(nr, nf);
              const target = this.board[targetSq];
              if (target) {
                if (target.color === enemy) moves.push({ from: sq, to: targetSq });
                break;
              }
              moves.push({ from: sq, to: targetSq });
              nr += dr; nf += df;
            }
          }
          break;
        }

        case 'R': {
          const dirs = [[0,1],[0,-1],[1,0],[-1,0]];
          for (const [dr, df] of dirs) {
            let nr = r + dr, nf = f + df;
            while (this.isInBounds(nr, nf)) {
              const targetSq = this.toIndex(nr, nf);
              const target = this.board[targetSq];
              if (target) {
                if (target.color === enemy) moves.push({ from: sq, to: targetSq });
                break;
              }
              moves.push({ from: sq, to: targetSq });
              nr += dr; nf += df;
            }
          }
          break;
        }

        case 'Q': {
          const dirs = [[0,1],[0,-1],[1,0],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]];
          for (const [dr, df] of dirs) {
            let nr = r + dr, nf = f + df;
            while (this.isInBounds(nr, nf)) {
              const targetSq = this.toIndex(nr, nf);
              const target = this.board[targetSq];
              if (target) {
                if (target.color === enemy) moves.push({ from: sq, to: targetSq });
                break;
              }
              moves.push({ from: sq, to: targetSq });
              nr += dr; nf += df;
            }
          }
          break;
        }

        case 'K': {
          const dirs = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
          for (const [dr, df] of dirs) {
            const nr = r + dr, nf = f + df;
            if (!this.isInBounds(nr, nf)) continue;
            const targetSq = this.toIndex(nr, nf);
            const target = this.board[targetSq];
            if (!target || target.color === enemy) {
              moves.push({ from: sq, to: targetSq });
            }
          }

          const baseRank = color === 'white' ? 7 : 0;
          if (r === baseRank && f === 4) {
            const ksRights = color === 'white' ? 'wK' : 'bK';
            const qsRights = color === 'white' ? 'wQ' : 'bQ';
            if (this.castlingRights[ksRights]) {
              if (!this.board[this.toIndex(baseRank, 5)] && !this.board[this.toIndex(baseRank, 6)]) {
                if (!this.isSquareAttacked(this.toIndex(baseRank, 4), enemy) &&
                    !this.isSquareAttacked(this.toIndex(baseRank, 5), enemy) &&
                    !this.isSquareAttacked(this.toIndex(baseRank, 6), enemy)) {
                  moves.push({ from: sq, to: this.toIndex(baseRank, 6), castle: 'K' });
                }
              }
            }
            if (this.castlingRights[qsRights]) {
              if (!this.board[this.toIndex(baseRank, 3)] && !this.board[this.toIndex(baseRank, 2)] && !this.board[this.toIndex(baseRank, 1)]) {
                if (!this.isSquareAttacked(this.toIndex(baseRank, 4), enemy) &&
                    !this.isSquareAttacked(this.toIndex(baseRank, 3), enemy) &&
                    !this.isSquareAttacked(this.toIndex(baseRank, 2), enemy)) {
                  moves.push({ from: sq, to: this.toIndex(baseRank, 2), castle: 'Q' });
                }
              }
            }
          }
          break;
        }
      }
    }

    return moves;
  }

  generateLegalMoves(color) {
    const pseudoMoves = this.generatePseudoLegalMoves(color || this.turn);
    const legal = [];
    const col = color || this.turn;

    for (const move of pseudoMoves) {
      const undo = this.makeMoveRaw(move);
      if (!this.isInCheck(col)) {
        legal.push(move);
      }
      this.undoMoveRaw(undo);
    }
    return legal;
  }

  makeMoveRaw(move) {
    const undo = {
      from: move.from,
      to: move.to,
      piece: this.board[move.from],
      captured: this.board[move.to],
      castlingRights: { ...this.castlingRights },
      enPassantTarget: this.enPassantTarget,
      halfmoveClock: this.halfmoveClock
    };

    this.board[move.to] = this.board[move.from];
    this.board[move.from] = null;

    if (move.enPassant) {
      const capturedSq = move.from + (move.to > move.from ? 8 : -8);
      undo.enPassantCaptured = this.board[capturedSq];
      undo.enPassantCapturedSq = capturedSq;
      this.board[capturedSq] = null;
    }

    if (move.promotion) {
      this.board[move.to] = { type: move.promotion, color: this.board[move.to]?.color || undo.piece.color };
    }

    if (move.castle) {
      const rank = this.rank(move.from);
      if (move.castle === 'K') {
        this.board[this.toIndex(rank, 5)] = this.board[this.toIndex(rank, 7)];
        this.board[this.toIndex(rank, 7)] = null;
      } else {
        this.board[this.toIndex(rank, 3)] = this.board[this.toIndex(rank, 0)];
        this.board[this.toIndex(rank, 0)] = null;
      }
    }

    return undo;
  }

  undoMoveRaw(undo) {
    this.board[undo.from] = undo.piece;
    this.board[undo.to] = undo.captured;

    if (undo.enPassantCaptured !== undefined) {
      this.board[undo.enPassantCapturedSq] = undo.enPassantCaptured;
    }

    if (undo.castle) {
      const rank = this.rank(undo.from);
      if (undo.castle === 'K') {
        this.board[this.toIndex(rank, 7)] = this.board[this.toIndex(rank, 5)];
        this.board[this.toIndex(rank, 5)] = null;
      } else {
        this.board[this.toIndex(rank, 0)] = this.board[this.toIndex(rank, 3)];
        this.board[this.toIndex(rank, 3)] = null;
      }
    }

    this.castlingRights = { ...undo.castlingRights };
    this.enPassantTarget = undo.enPassantTarget;
    this.halfmoveClock = undo.halfmoveClock;
  }

  makeMove(move) {
    if (this.gameOver) return false;

    const piece = this.board[move.from];
    if (!piece || piece.color !== this.turn) return false;

    const legalMoves = this.generateLegalMoves();
    const legal = legalMoves.find(m =>
      m.from === move.from && m.to === move.to &&
      (!m.promotion || m.promotion === move.promotion)
    );

    if (!legal) return false;

    const captured = this.board[move.to];
    const undo = this.makeMoveRaw(legal);

    if (captured) {
      this.capturedPieces[this.turn].push(captured);
    }

    if (legal.enPassant) {
      const epPiece = { type: 'P', color: this.turn === 'white' ? 'black' : 'white' };
      this.capturedPieces[this.turn].push(epPiece);
    }

    if (piece.type === 'P' || captured || legal.enPassant) {
      this.halfmoveClock = 0;
    } else {
      this.halfmoveClock++;
    }

    if (legal.doublePush) {
      const epRank = this.rank(move.from) + (this.turn === 'white' ? -1 : 1);
      this.enPassantTarget = this.toIndex(epRank, this.file(move.from));
    } else {
      this.enPassantTarget = null;
    }

    if (piece.type === 'K') {
      if (this.turn === 'white') { this.castlingRights.wK = false; this.castlingRights.wQ = false; }
      else { this.castlingRights.bK = false; this.castlingRights.bQ = false; }
    }
    if (piece.type === 'R') {
      if (move.from === 63) this.castlingRights.wK = false;
      if (move.from === 56) this.castlingRights.wQ = false;
      if (move.from === 7) this.castlingRights.bK = false;
      if (move.from === 0) this.castlingRights.bQ = false;
    }
    if (move.to === 63) this.castlingRights.wK = false;
    if (move.to === 56) this.castlingRights.wQ = false;
    if (move.to === 7) this.castlingRights.bK = false;
    if (move.to === 0) this.castlingRights.bQ = false;

    const notation = this.getMoveNotation(legal, piece, captured);
    this.moveHistory.push({
      move: legal,
      piece,
      captured,
      notation,
      fen: this.getFEN()
    });

    this.turn = this.turn === 'white' ? 'black' : 'white';
    if (this.turn === 'white') this.fullmoveNumber++;
    this.savePosition();

    this.checkGameEnd();
    return true;
  }

  getMoveNotation(move, piece, captured) {
    if (move.castle === 'K') return 'O-O';
    if (move.castle === 'Q') return 'O-O-O';

    let note = '';
    if (piece.type !== 'P') {
      note = piece.type;
      const allLegal = this.generateLegalMoves(piece.color === 'white' ? 'black' : 'white');
    }

    if (piece.type === 'P' && captured) {
      note = 'abcdefgh'[move.from % 8] + 'x';
    } else if (captured) {
      note += 'x';
    }

    note += this.toAlgebraic(move.to);

    if (move.promotion) {
      note += '=' + move.promotion;
    }

    const enemy = piece.color === 'white' ? 'black' : 'white';
    const tempTurn = this.turn;
    this.turn = piece.color === 'white' ? 'black' : 'white';
    if (this.isInCheck(enemy)) {
      const enemyMoves = this.generateLegalMoves(enemy);
      if (enemyMoves.length === 0) note += '#';
      else note += '+';
    }
    this.turn = tempTurn;

    return note;
  }

  getFEN() {
    let fen = '';
    for (let r = 0; r < 8; r++) {
      let empty = 0;
      for (let f = 0; f < 8; f++) {
        const p = this.board[r * 8 + f];
        if (p) {
          if (empty > 0) { fen += empty; empty = 0; }
          fen += p.color === 'white' ? p.type.toLowerCase() : p.type;
        } else {
          empty++;
        }
      }
      if (empty > 0) fen += empty;
      if (r < 7) fen += '/';
    }
    fen += ' ' + (this.turn === 'white' ? 'w' : 'b');
    let castling = '';
    if (this.castlingRights.wK) castling += 'K';
    if (this.castlingRights.wQ) castling += 'Q';
    if (this.castlingRights.bK) castling += 'k';
    if (this.castlingRights.bQ) castling += 'q';
    fen += ' ' + (castling || '-');
    fen += ' ' + (this.enPassantTarget ? this.toAlgebraic(this.enPassantTarget) : '-');
    fen += ' ' + this.halfmoveClock;
    fen += ' ' + this.fullmoveNumber;
    return fen;
  }

  checkGameEnd() {
    const legalMoves = this.generateLegalMoves();

    if (legalMoves.length === 0) {
      this.gameOver = true;
      if (this.isInCheck(this.turn)) {
        this.gameResult = this.turn === 'white' ? 'Black wins by checkmate' : 'White wins by checkmate';
      } else {
        this.gameResult = 'Draw by stalemate';
      }
      return;
    }

    if (this.halfmoveClock >= 100) {
      this.gameOver = true;
      this.gameResult = 'Draw by 50-move rule';
      return;
    }

    const hash = this.getBoardHash();
    let count = 0;
    for (const h of this.positionHistory) {
      if (h === hash) count++;
    }
    if (count >= 3) {
      this.gameOver = true;
      this.gameResult = 'Draw by threefold repetition';
      return;
    }

    const material = { white: 0, black: 0 };
    let minorPieces = 0;
    for (let i = 0; i < 64; i++) {
      const p = this.board[i];
      if (!p) continue;
      material[p.color] += PIECE_VALUES[p.type];
      if (p.type !== 'K' && p.type !== 'P' && p.type !== 'Q') minorPieces++;
    }

    if (material.white === PIECE_VALUES.K && material.black === PIECE_VALUES.K && minorPieces === 0) {
      this.gameOver = true;
      this.gameResult = 'Draw by insufficient material';
      return;
    }
  }

  evaluate() {
    let score = 0;
    for (let i = 0; i < 64; i++) {
      const p = this.board[i];
      if (!p) continue;
      const val = PIECE_VALUES[p.type];
      const pstKey = p.type === 'K' && p.color === 'black' ? 'k' : p.type;
      const pstVal = PST[pstKey] ? PST[pstKey][p.color === 'white' ? i : (7 - Math.floor(i / 8)) * 8 + (i % 8)] : 0;
      const materialVal = val + pstVal;
      score += p.color === 'white' ? materialVal : -materialVal;
    }
    return this.turn === 'white' ? score : -score;
  }
}
