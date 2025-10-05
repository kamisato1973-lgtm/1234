// Неоновые шахматы - Симулятор для обучения
class ChessSimulator {
  constructor() {
    this.board = this.initializeBoard();
    this.selectedSquare = null;
    this.gameStatus = 'Готов к обучению';
    this.moveHistory = [];
    this.moveCounter = 0;
    this.audioContext = null;
    
    this.chessPieces = {
      white: {
        king: '♔',
        queen: '♕',
        rook: '♖',
        bishop: '♗',
        knight: '♘',
        pawn: '♙'
      },
      black: {
        king: '♚',
        queen: '♛',
        rook: '♜',
        bishop: '♝',
        knight: '♞',
        pawn: '♟'
      }
    };
    
    this.initializeGame();
    this.initializeAudio();
  }
  
  initializeAudio() {
    try {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      console.log('Web Audio API не поддерживается');
    }
  }
  
  playMoveSound() {
    if (!this.audioContext) return;
    
    // Создаем звук капли воды
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    // Настройки звука - как капля воды
    oscillator.frequency.setValueAtTime(800, this.audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(200, this.audioContext.currentTime + 0.3);
    
    oscillator.type = 'sine';
    
    // Плавное затухание
    gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.3);
    
    oscillator.start(this.audioContext.currentTime);
    oscillator.stop(this.audioContext.currentTime + 0.3);
  }
  
  initializeBoard() {
    const board = Array(8).fill(null).map(() => Array(8).fill(null));
    
    // Расстановка черных фигур
    board[0] = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'].map(piece => ({ type: piece, color: 'black' }));
    board[1] = Array(8).fill({ type: 'pawn', color: 'black' });
    
    // Расстановка белых фигур
    board[6] = Array(8).fill({ type: 'pawn', color: 'white' });
    board[7] = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'].map(piece => ({ type: piece, color: 'white' }));
    
    return board;
  }
  
  initializeGame() {
    this.createChessBoard();
    this.setupEventListeners();
    this.updateGameStatus();
  }
  
  createChessBoard() {
    const boardElement = document.getElementById('chessBoard');
    boardElement.innerHTML = '';
    
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const square = document.createElement('div');
        square.className = `chess-square ${(row + col) % 2 === 0 ? 'light' : 'dark'}`;
        square.dataset.row = row;
        square.dataset.col = col;
        
        const piece = this.board[row][col];
        if (piece) {
          const pieceElement = document.createElement('div');
          pieceElement.className = `chess-piece ${piece.color}`;
          pieceElement.textContent = this.chessPieces[piece.color][piece.type];
          pieceElement.draggable = true;
          square.appendChild(pieceElement);
        }
        
        boardElement.appendChild(square);
      }
    }
  }
  
  setupEventListeners() {
    const boardElement = document.getElementById('chessBoard');
    const resetBtn = document.getElementById('resetBtn');
    const undoBtn = document.getElementById('undoBtn');
    const showMovesBtn = document.getElementById('showMovesBtn');
    const clearMovesBtn = document.getElementById('clearMovesBtn');
    const copyMovesBtn = document.getElementById('copyMovesBtn');
    
    // Обработка кликов по клеткам
    boardElement.addEventListener('click', (e) => {
      const square = e.target.closest('.chess-square');
      if (!square) return;
      
      const row = parseInt(square.dataset.row);
      const col = parseInt(square.dataset.col);
      
      this.handleSquareClick(row, col);
    });
    
    // Обработка drag & drop
    boardElement.addEventListener('dragstart', (e) => {
      if (e.target.classList.contains('chess-piece')) {
        const square = e.target.closest('.chess-square');
        const row = parseInt(square.dataset.row);
        const col = parseInt(square.dataset.col);
        
        this.selectedSquare = { row, col };
        e.target.classList.add('dragging');
      }
    });
    
    boardElement.addEventListener('dragover', (e) => {
      e.preventDefault();
    });
    
    boardElement.addEventListener('drop', (e) => {
      e.preventDefault();
      const square = e.target.closest('.chess-square');
      if (!square) return;
      
      const row = parseInt(square.dataset.row);
      const col = parseInt(square.dataset.col);
      
      if (this.selectedSquare) {
        this.handleMove(this.selectedSquare.row, this.selectedSquare.col, row, col);
        this.selectedSquare = null;
      }
      
      // Убираем класс dragging со всех фигур
      document.querySelectorAll('.chess-piece').forEach(piece => {
        piece.classList.remove('dragging');
      });
    });
    
    // Кнопки управления
    resetBtn.addEventListener('click', () => this.resetGame());
    undoBtn.addEventListener('click', () => this.undoMove());
    showMovesBtn.addEventListener('click', () => this.showMoves());
    clearMovesBtn.addEventListener('click', () => this.clearMoves());
    copyMovesBtn.addEventListener('click', () => this.copyMoves());
  }
  
  handleSquareClick(row, col) {
    const piece = this.board[row][col];
    
    if (this.selectedSquare) {
      // Если выбрана клетка, делаем ход (без ограничений)
      this.handleMove(this.selectedSquare.row, this.selectedSquare.col, row, col);
      this.clearSelection();
    } else if (piece) {
      // Выбираем любую фигуру
      this.selectSquare(row, col);
    }
  }
  
  selectSquare(row, col) {
    this.clearSelection();
    this.selectedSquare = { row, col };
    
    const square = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
    square.classList.add('selected');
  }
  
  clearSelection() {
    this.selectedSquare = null;
    document.querySelectorAll('.chess-square').forEach(square => {
      square.classList.remove('selected', 'possible-move');
    });
  }
  
  handleMove(fromRow, fromCol, toRow, toCol) {
    const piece = this.board[fromRow][fromCol];
    if (!piece) {
      this.clearSelection();
      return false;
    }
    
    // Сохраняем ход в историю
    const move = {
      from: { row: fromRow, col: fromCol },
      to: { row: toRow, col: toCol },
      piece: piece,
      captured: this.board[toRow][toCol],
      moveNumber: this.moveCounter + 1
    };
    
    this.moveHistory.push(move);
    this.moveCounter++;
    
    // Перемещаем фигуру
    this.board[toRow][toCol] = piece;
    this.board[fromRow][fromCol] = null;
    
    this.clearSelection();
    this.createChessBoard();
    this.updateMovesLog();
    this.updateGameStatus();
    
    // Воспроизводим звук при перемещении
    this.playMoveSound();
    
    return true;
  }
  
  isValidMove(fromRow, fromCol, toRow, toCol) {
    const piece = this.board[fromRow][fromCol];
    
    if (!piece) return false;
    if (fromRow === toRow && fromCol === toCol) return false;
    
    // В симуляторе разрешаем любые ходы
    return true;
  }
  
  isBasicValidMove(piece, fromRow, fromCol, toRow, toCol) {
    const rowDiff = Math.abs(toRow - fromRow);
    const colDiff = Math.abs(toCol - fromCol);
    
    switch (piece.type) {
      case 'pawn':
        return this.isValidPawnMove(piece, fromRow, fromCol, toRow, toCol);
      case 'rook':
        return (rowDiff === 0 || colDiff === 0) && this.isPathClear(fromRow, fromCol, toRow, toCol);
      case 'bishop':
        return rowDiff === colDiff && this.isPathClear(fromRow, fromCol, toRow, toCol);
      case 'queen':
        return ((rowDiff === 0 || colDiff === 0) || (rowDiff === colDiff)) && this.isPathClear(fromRow, fromCol, toRow, toCol);
      case 'king':
        return rowDiff <= 1 && colDiff <= 1;
      case 'knight':
        return (rowDiff === 2 && colDiff === 1) || (rowDiff === 1 && colDiff === 2);
      default:
        return true;
    }
  }
  
  isValidPawnMove(piece, fromRow, fromCol, toRow, toCol) {
    const direction = piece.color === 'white' ? -1 : 1;
    const startRow = piece.color === 'white' ? 6 : 1;
    const rowDiff = toRow - fromRow;
    const colDiff = Math.abs(toCol - fromCol);
    
    // Движение вперед
    if (colDiff === 0 && this.board[toRow][toCol] === null) {
      if (rowDiff === direction) return true;
      if (fromRow === startRow && rowDiff === 2 * direction) return true;
    }
    
    // Взятие по диагонали
    if (colDiff === 1 && rowDiff === direction && this.board[toRow][toCol] !== null) {
      return true;
    }
    
    return false;
  }
  
  isPathClear(fromRow, fromCol, toRow, toCol) {
    const rowStep = toRow > fromRow ? 1 : toRow < fromRow ? -1 : 0;
    const colStep = toCol > fromCol ? 1 : toCol < fromCol ? -1 : 0;
    
    let currentRow = fromRow + rowStep;
    let currentCol = fromCol + colStep;
    
    while (currentRow !== toRow || currentCol !== toCol) {
      if (this.board[currentRow][currentCol] !== null) {
        return false;
      }
      currentRow += rowStep;
      currentCol += colStep;
    }
    
    return true;
  }
  
  updateGameStatus() {
    const gameStatusElement = document.getElementById('gameStatus');
    gameStatusElement.textContent = `Ходов сделано: ${this.moveCounter}`;
  }
  
  updateMovesLog() {
    const movesList = document.getElementById('movesList');
    
    if (this.moveHistory.length === 0) {
      movesList.innerHTML = '<p class="no-moves">Ходы не записаны</p>';
      return;
    }
    
    const lastMove = this.moveHistory[this.moveHistory.length - 1];
    const moveText = this.formatMove(lastMove);
    
    const moveItem = document.createElement('div');
    moveItem.className = `move-item ${lastMove.piece.color}`;
    moveItem.textContent = `${lastMove.moveNumber}. ${moveText}`;
    
    // Убираем "Ходы не записаны" если есть
    const noMoves = movesList.querySelector('.no-moves');
    if (noMoves) {
      noMoves.remove();
    }
    
    movesList.appendChild(moveItem);
    movesList.scrollTop = movesList.scrollHeight;
  }
  
  formatMove(move) {
    const fromSquare = this.getSquareNotation(move.from.row, move.from.col);
    const toSquare = this.getSquareNotation(move.to.row, move.to.col);
    const pieceName = this.getPieceName(move.piece.type);
    const capture = move.captured ? 'x' : '-';
    
    return `${pieceName}${fromSquare}${capture}${toSquare}`;
  }
  
  getSquareNotation(row, col) {
    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];
    return files[col] + ranks[row];
  }
  
  getPieceName(type) {
    const names = {
      king: 'K',
      queen: 'Q',
      rook: 'R',
      bishop: 'B',
      knight: 'N',
      pawn: ''
    };
    return names[type] || '';
  }
  
  showMoves() {
    const movesDisplay = document.getElementById('movesDisplay');
    const movesText = document.getElementById('movesText');
    
    let text = '';
    for (let i = 0; i < this.moveHistory.length; i++) {
      const move = this.moveHistory[i];
      const moveText = this.formatMove(move);
      text += `${move.moveNumber}. ${moveText}\n`;
    }
    
    movesText.value = text;
    movesDisplay.style.display = 'block';
  }
  
  clearMoves() {
    this.moveHistory = [];
    this.moveCounter = 0;
    this.updateMovesLog();
    
    const movesDisplay = document.getElementById('movesDisplay');
    movesDisplay.style.display = 'none';
  }
  
  copyMoves() {
    const movesText = document.getElementById('movesText');
    movesText.select();
    document.execCommand('copy');
    
    // Показываем уведомление
    const button = document.getElementById('copyMovesBtn');
    const originalText = button.textContent;
    button.textContent = 'Скопировано!';
    button.style.background = 'linear-gradient(45deg, var(--neon-green), var(--neon-cyan))';
    
    setTimeout(() => {
      button.textContent = originalText;
      button.style.background = 'linear-gradient(45deg, var(--neon-purple), var(--neon-blue))';
    }, 1000);
  }
  
  resetGame() {
    this.board = this.initializeBoard();
    this.selectedSquare = null;
    this.gameStatus = 'Готов к обучению';
    this.moveHistory = [];
    this.moveCounter = 0;
    
    this.clearSelection();
    this.createChessBoard();
    this.updateGameStatus();
    this.updateMovesLog();
    
    const movesDisplay = document.getElementById('movesDisplay');
    movesDisplay.style.display = 'none';
  }
  
  undoMove() {
    if (this.moveHistory.length === 0) return;
    
    const lastMove = this.moveHistory.pop();
    this.moveCounter--;
    
    // Возвращаем фигуру на место
    this.board[lastMove.from.row][lastMove.from.col] = lastMove.piece;
    this.board[lastMove.to.row][lastMove.to.col] = lastMove.captured;
    
    this.clearSelection();
    this.createChessBoard();
    this.updateGameStatus();
    this.updateMovesLog();
  }
}

// Инициализация симулятора при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
  new ChessSimulator();
});
