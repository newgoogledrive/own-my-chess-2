import {
  applyMove,
  createRandomPosition,
  formatSquare,
  getGameState,
  getLegalMoves,
  opposite,
} from "./chess.js";

const GLYPHS = {
  white: {
    king: "♔",
    queen: "♕",
    rook: "♖",
    bishop: "♗",
    knight: "♘",
    pawn: "♙",
  },
  black: {
    king: "♚",
    queen: "♛",
    rook: "♜",
    bishop: "♝",
    knight: "♞",
    pawn: "♟",
  },
};

const boardElement = document.querySelector("#board");
const turnElement = document.querySelector("#turn");
const statusElement = document.querySelector("#status");
const randomizeButton = document.querySelector("#randomize");
const moveLogElement = document.querySelector("#move-log");

let board;
let turn = "white";
let selected = null;
let legalMoves = [];
let moveLog = [];

function titleCase(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function render() {
  boardElement.replaceChildren();
  const state = getGameState(board, turn);

  for (let row = 0; row < 8; row += 1) {
    for (let column = 0; column < 8; column += 1) {
      const square = document.createElement("button");
      const piece = board[row][column];
      const isSelected = selected?.row === row && selected?.column === column;
      const targetMove = legalMoves.find(
        (move) => move.row === row && move.column === column,
      );

      square.type = "button";
      square.className = `square ${(row + column) % 2 ? "dark" : "light"}`;
      square.dataset.row = row;
      square.dataset.column = column;
      square.setAttribute("role", "gridcell");
      square.setAttribute(
        "aria-label",
        piece
          ? `${titleCase(piece.color)} ${piece.type} on ${formatSquare(row, column)}`
          : `Empty square ${formatSquare(row, column)}`,
      );

      if (isSelected) square.classList.add("selected");
      if (targetMove) square.classList.add(piece ? "capture" : "legal");

      if (piece) {
        const glyph = document.createElement("span");
        glyph.className = `piece ${piece.color}`;
        glyph.textContent = GLYPHS[piece.color][piece.type];
        glyph.setAttribute("aria-hidden", "true");
        square.append(glyph);
      }

      square.addEventListener("click", () => handleSquareClick(row, column));
      boardElement.append(square);
    }
  }

  turnElement.textContent = `${titleCase(turn)} to move`;
  if (state === "checkmate") {
    statusElement.textContent = `${titleCase(opposite(turn))} wins by checkmate`;
  } else if (state === "stalemate") {
    statusElement.textContent = "Draw by stalemate";
  } else if (state === "check") {
    statusElement.textContent = `${titleCase(turn)} is in check`;
  } else {
    statusElement.textContent = selected ? "Choose a highlighted square" : "Choose a piece";
  }

  renderMoveLog();
}

function renderMoveLog() {
  moveLogElement.replaceChildren();
  if (!moveLog.length) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = "No moves yet";
    moveLogElement.append(empty);
    return;
  }

  moveLog.forEach((entry) => {
    const item = document.createElement("li");
    item.textContent = entry;
    moveLogElement.append(item);
  });
}

function handleSquareClick(row, column) {
  const piece = board[row][column];

  if (selected) {
    const target = legalMoves.find((move) => move.row === row && move.column === column);
    if (target) {
      const movingPiece = board[selected.row][selected.column];
      board = applyMove(board, selected, target);
      moveLog.push(
        `${titleCase(turn)} ${movingPiece.type}: ${formatSquare(selected.row, selected.column)} → ${formatSquare(row, column)}`,
      );
      turn = opposite(turn);
      selected = null;
      legalMoves = [];
      render();
      return;
    }
  }

  if (piece?.color === turn) {
    selected = { row, column };
    legalMoves = getLegalMoves(board, row, column);
  } else {
    selected = null;
    legalMoves = [];
  }
  render();
}

function randomize() {
  board = createRandomPosition();
  turn = "white";
  selected = null;
  legalMoves = [];
  moveLog = [];
  render();
}

randomizeButton.addEventListener("click", randomize);
randomize();
