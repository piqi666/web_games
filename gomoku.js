// 游戏常量配置
const BOARD_SIZE = 15;
const WIN_COUNT = 5;
const EMPTY = 0;
const BLACK = 1;
const WHITE = 2;

// 方向向量：水平、垂直、左斜、右斜
const DIRECTIONS = [
    { dx: 1, dy: 0 },   // 水平
    { dx: 0, dy: 1 },   // 垂直
    { dx: 1, dy: 1 },   // 右斜
    { dx: 1, dy: -1 }   // 左斜
];

// 游戏状态变量
let canvas, ctx;
let board = [];
let currentPlayer = BLACK;
let moveHistory = [];
let isGameOver = false;
let blackTime = 0;
let whiteTime = 0;
let timerInterval = null;
let moveCount = 0;
let lastMovePosition = null;

// DOM元素引用
let blackPlayerEl, whitePlayerEl, moveCountEl;
let blackTimerEl, whiteTimerEl;
let historyListEl, winnerOverlayEl, winnerTextEl;
let undoBtnEl;

// 初始化游戏
function initGame() {
    canvas = document.getElementById('board-canvas');
    ctx = canvas.getContext('2d');

    blackPlayerEl = document.getElementById('black-player');
    whitePlayerEl = document.getElementById('white-player');
    moveCountEl = document.getElementById('move-count');
    blackTimerEl = document.getElementById('black-timer');
    whiteTimerEl = document.getElementById('white-timer');
    historyListEl = document.getElementById('history-list');
    winnerOverlayEl = document.getElementById('winner-overlay');
    winnerTextEl = document.getElementById('winner-text');
    undoBtnEl = document.getElementById('undo-btn');

    document.getElementById('restart-btn').addEventListener('click', restartGame);
    document.getElementById('new-game-btn').addEventListener('click', newGame);
    document.getElementById('undo-btn').addEventListener('click', undoMove);
    document.getElementById('play-again-btn').addEventListener('click', newGame);
    canvas.addEventListener('click', handleBoardClick);

    newGame();
}

// 初始化新游戏
function newGame() {
    board = Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(EMPTY));
    currentPlayer = BLACK;
    moveHistory = [];
    isGameOver = false;
    blackTime = 0;
    whiteTime = 0;
    moveCount = 0;
    lastMovePosition = null;

    clearInterval(timerInterval);
    timerInterval = setInterval(updateTimer, 1000);

    updateUI();
    drawBoard();
    hideWinner();
}

// 重新开始当前游戏
function restartGame() {
    clearInterval(timerInterval);
    isGameOver = false;
    currentPlayer = BLACK;
    moveHistory = [];
    blackTime = 0;
    whiteTime = 0;
    moveCount = 0;
    lastMovePosition = null;

    board = Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(EMPTY));
    
    clearInterval(timerInterval);
    timerInterval = setInterval(updateTimer, 1000);

    updateUI();
    drawBoard();
    hideWinner();
}

// 绘制棋盘
function drawBoard() {
    const cellSize = canvas.width / BOARD_SIZE;
    const padding = cellSize / 2;

    ctx.fillStyle = '#DEB887';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;

    for (let i = 0; i < BOARD_SIZE; i++) {
        ctx.beginPath();
        ctx.moveTo(padding, padding + i * cellSize);
        ctx.lineTo(canvas.width - padding, padding + i * cellSize);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(padding + i * cellSize, padding);
        ctx.lineTo(padding + i * cellSize, canvas.height - padding);
        ctx.stroke();
    }

    drawStarPoints();

    for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
            if (board[row][col] !== EMPTY) {
                drawPiece(row, col, board[row][col]);
            }
        }
    }

    if (lastMovePosition) {
        drawLastMoveMarker(lastMovePosition.row, lastMovePosition.col);
    }
}

// 绘制星位点
function drawStarPoints() {
    const cellSize = canvas.width / BOARD_SIZE;
    const padding = cellSize / 2;
    const starPoints = [
        { row: 3, col: 3 }, { row: 3, col: 11 },
        { row: 11, col: 3 }, { row: 11, col: 11 },
        { row: 7, col: 7 }
    ];

    ctx.fillStyle = '#000';
    starPoints.forEach(point => {
        ctx.beginPath();
        ctx.arc(
            padding + point.col * cellSize,
            padding + point.row * cellSize,
            4,
            0,
            Math.PI * 2
        );
        ctx.fill();
    });
}

// 绘制棋子
function drawPiece(row, col, player) {
    const cellSize = canvas.width / BOARD_SIZE;
    const padding = cellSize / 2;
    const x = padding + col * cellSize;
    const y = padding + row * cellSize;
    const radius = cellSize * 0.42;

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);

    const gradient = ctx.createRadialGradient(
        x - radius * 0.3, y - radius * 0.3, 0,
        x, y, radius
    );

    if (player === BLACK) {
        gradient.addColorStop(0, '#444');
        gradient.addColorStop(1, '#000');
    } else {
        gradient.addColorStop(0, '#fff');
        gradient.addColorStop(1, '#ddd');
    }

    ctx.fillStyle = gradient;
    ctx.fill();

    ctx.strokeStyle = player === BLACK ? '#333' : '#bbb';
    ctx.lineWidth = 1;
    ctx.stroke();
}

// 绘制最后一手标记
function drawLastMoveMarker(row, col) {
    const cellSize = canvas.width / BOARD_SIZE;
    const padding = cellSize / 2;
    const x = padding + col * cellSize;
    const y = padding + row * cellSize;

    ctx.beginPath();
    ctx.arc(x, y, cellSize * 0.15, 0, Math.PI * 2);
    ctx.strokeStyle = '#e74c3c';
    ctx.lineWidth = 2;
    ctx.stroke();
}

// 处理棋盘点击
function handleBoardClick(e) {
    if (isGameOver) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    const cellSize = canvas.width / BOARD_SIZE;
    const padding = cellSize / 2;

    const col = Math.round((x - padding) / cellSize);
    const row = Math.round((y - padding) / cellSize);

    if (isValidMove(row, col)) {
        placePiece(row, col);
    }
}

// 检查落子位置是否合法
function isValidMove(row, col) {
    return row >= 0 && row < BOARD_SIZE && 
           col >= 0 && col < BOARD_SIZE && 
           board[row][col] === EMPTY;
}

// 落子
function placePiece(row, col) {
    board[row][col] = currentPlayer;
    moveHistory.push({ row, col, player: currentPlayer });
    lastMovePosition = { row, col };
    moveCount++;
    moveCountEl.textContent = moveCount;

    drawBoard();

    if (checkWin(row, col)) {
        endGame(currentPlayer);
        return;
    }

    if (isBoardFull()) {
        endGame(EMPTY);
        return;
    }

    currentPlayer = currentPlayer === BLACK ? WHITE : BLACK;
    updatePlayerIndicator();
    updateUndoButton();
    addHistoryItem(moveCount, row, col, currentPlayer === BLACK ? WHITE : BLACK);
}

// 检查是否获胜
function checkWin(row, col) {
    const player = board[row][col];

    for (const { dx, dy } of DIRECTIONS) {
        let count = 1;

        for (let dir = 1; dir <= 4; dir++) {
            const newRow = row + dx * dir;
            const newCol = col + dy * dir;

            if (newRow >= 0 && newRow < BOARD_SIZE && 
                newCol >= 0 && newCol < BOARD_SIZE && 
                board[newRow][newCol] === player) {
                count++;
            } else {
                break;
            }
        }

        for (let dir = 1; dir <= 4; dir++) {
            const newRow = row - dx * dir;
            const newCol = col - dy * dir;

            if (newRow >= 0 && newRow < BOARD_SIZE && 
                newCol >= 0 && newCol < BOARD_SIZE && 
                board[newRow][newCol] === player) {
                count++;
            } else {
                break;
            }
        }

        if (count >= WIN_COUNT) {
            return true;
        }
    }

    return false;
}

// 检查棋盘是否已满
function isBoardFull() {
    for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
            if (board[row][col] === EMPTY) {
                return false;
            }
        }
    }
    return true;
}

// 结束游戏
function endGame(winner) {
    isGameOver = true;
    clearInterval(timerInterval);

    if (winner === EMPTY) {
        winnerTextEl.textContent = '平局！';
    } else {
        winnerTextEl.textContent = (winner === BLACK ? '黑方' : '白方') + ' 获胜！';
    }

    showWinner();
}

// 显示胜利界面
function showWinner() {
    winnerOverlayEl.classList.add('show');
}

// 隐藏胜利界面
function hideWinner() {
    winnerOverlayEl.classList.remove('show');
}

// 悔棋
function undoMove() {
    if (moveHistory.length === 0 || isGameOver) return;

    const lastMove = moveHistory.pop();
    board[lastMove.row][lastMove.col] = EMPTY;
    currentPlayer = lastMove.player;
    moveCount--;

    if (moveHistory.length > 0) {
        const prevMove = moveHistory[moveHistory.length - 1];
        lastMovePosition = { row: prevMove.row, col: prevMove.col };
    } else {
        lastMovePosition = null;
    }

    moveCountEl.textContent = moveCount;
    updatePlayerIndicator();
    updateUndoButton();
    removeLastHistoryItem();
    drawBoard();
}

// 更新玩家指示器
function updatePlayerIndicator() {
    if (currentPlayer === BLACK) {
        blackPlayerEl.classList.add('active');
        whitePlayerEl.classList.remove('active');
    } else {
        whitePlayerEl.classList.add('active');
        blackPlayerEl.classList.remove('active');
    }
}

// 更新UI
function updateUI() {
    moveCountEl.textContent = moveCount;
    blackTimerEl.textContent = formatTime(blackTime);
    whiteTimerEl.textContent = formatTime(whiteTime);
    updatePlayerIndicator();
    updateUndoButton();
    clearHistoryList();
}

// 更新悔棋按钮状态
function updateUndoButton() {
    undoBtnEl.disabled = moveHistory.length === 0 || isGameOver;
}

// 更新计时器
function updateTimer() {
    if (isGameOver) return;

    if (currentPlayer === BLACK) {
        blackTime++;
        blackTimerEl.textContent = formatTime(blackTime);
    } else {
        whiteTime++;
        whiteTimerEl.textContent = formatTime(whiteTime);
    }
}

// 格式化时间
function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

// 添加历史记录项
function addHistoryItem(step, row, col, player) {
    if (historyListEl.querySelector('.empty-hint')) {
        historyListEl.innerHTML = '';
    }

    const item = document.createElement('div');
    item.className = 'history-item';
    item.innerHTML = `
        <span class="step-num">${step}.</span>
        <span class="piece ${player === BLACK ? 'black-piece' : 'white-piece'}"></span>
        <span class="position">(${String.fromCharCode(65 + col)}${row + 1})</span>
    `;
    historyListEl.appendChild(item);
    historyListEl.scrollTop = historyListEl.scrollHeight;
}

// 移除最后一条历史记录
function removeLastHistoryItem() {
    const items = historyListEl.querySelectorAll('.history-item');
    if (items.length > 0) {
        items[items.length - 1].remove();
    }
    if (historyListEl.children.length === 0) {
        historyListEl.innerHTML = '<p class="empty-hint">暂无记录</p>';
    }
}

// 清空历史记录
function clearHistoryList() {
    historyListEl.innerHTML = '<p class="empty-hint">暂无记录</p>';
}

// 页面加载完成后初始化游戏
window.addEventListener('DOMContentLoaded', initGame);