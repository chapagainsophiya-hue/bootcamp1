class ChessAI {
  constructor(engine) {
    this.engine = engine;
    this.maxDepth = 4;
    this.nodesSearched = 0;
    this.transpositionTable = new Map();
  }

  orderMoves(moves, color) {
    return moves.sort((a, b) => {
      let scoreA = 0, scoreB = 0;
      const capA = this.engine.board[a.to];
      const capB = this.engine.board[b.to];
      if (capA) scoreA += PIECE_VALUES[capA.type] * 10 - PIECE_VALUES[this.engine.board[a.from].type];
      if (capB) scoreB += PIECE_VALUES[capB.type] * 10 - PIECE_VALUES[this.engine.board[b.from].type];
      if (a.promotion) scoreA += PIECE_VALUES[a.promotion];
      if (b.promotion) scoreB += PIECE_VALUES[b.promotion];
      if (a.castle) scoreA += 50;
      if (b.castle) scoreB += 50;
      return scoreB - scoreA;
    });
  }

  quiescence(alpha, beta, color) {
    this.nodesSearched++;
    const standPat = this.engine.evaluate();

    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;

    const allMoves = this.engine.generateLegalMoves(color);
    const captures = allMoves.filter(m => this.engine.board[m.to] || m.enPassant);

    for (const move of this.orderMoves(captures, color)) {
      const undo = this.engine.makeMoveRaw(move);
      const score = -this.quiescence(-beta, -alpha, color === 'white' ? 'black' : 'white');
      this.engine.undoMoveRaw(undo);

      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    }

    return alpha;
  }

  minimax(depth, alpha, beta, maximizing, color) {
    this.nodesSearched++;

    if (depth === 0) {
      return this.quiescence(alpha, beta, color);
    }

    const moves = this.engine.generateLegalMoves(color);

    if (moves.length === 0) {
      if (this.engine.isInCheck(color)) {
        return maximizing ? -100000 + (this.maxDepth - depth) : 100000 - (this.maxDepth - depth);
      }
      return 0;
    }

    const orderedMoves = this.orderMoves(moves, color);

    if (maximizing) {
      let maxEval = -Infinity;
      for (const move of orderedMoves) {
        const undo = this.engine.makeMoveRaw(move);
        const evalScore = this.minimax(depth - 1, alpha, beta, false, color === 'white' ? 'black' : 'white');
        this.engine.undoMoveRaw(undo);
        maxEval = Math.max(maxEval, evalScore);
        alpha = Math.max(alpha, evalScore);
        if (beta <= alpha) break;
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      for (const move of orderedMoves) {
        const undo = this.engine.makeMoveRaw(move);
        const evalScore = this.minimax(depth - 1, alpha, beta, true, color === 'white' ? 'black' : 'white');
        this.engine.undoMoveRaw(undo);
        minEval = Math.min(minEval, evalScore);
        beta = Math.min(beta, evalScore);
        if (beta <= alpha) break;
      }
      return minEval;
    }
  }

  getBestMove(depth) {
    this.nodesSearched = 0;
    const color = this.engine.turn;
    const moves = this.engine.generateLegalMoves(color);

    if (moves.length === 0) return null;

    let bestMove = moves[0];
    let bestScore = -Infinity;

    const orderedMoves = this.orderMoves(moves, color);

    for (const move of orderedMoves) {
      const undo = this.engine.makeMoveRaw(move);
      const score = -this.minimax(depth - 1, -Infinity, Infinity, false, color === 'white' ? 'black' : 'white');
      this.engine.undoMoveRaw(undo);

      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }

    console.log(`AI searched ${this.nodesSearched} nodes, best score: ${bestScore}`);
    return bestMove;
  }

  setDifficulty(level) {
    switch (level) {
      case 'easy': this.maxDepth = 2; break;
      case 'medium': this.maxDepth = 3; break;
      case 'hard': this.maxDepth = 4; break;
      case 'expert': this.maxDepth = 5; break;
    }
  }
}
