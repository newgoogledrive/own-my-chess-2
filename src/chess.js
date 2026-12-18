export const COLORS = ["white", "black"];
export const PIECE_TYPES = ["king", "queen", "rook", "bishop", "knight", "pawn"];

const RANDOM_TYPES = PIECE_TYPES.filter((type) => type !== "king");

export function cloneBoard(board) {
  return board.map((row) => row.map((piece) => (piece ? { ...piece } : null)));
}

export function opposite(color) {
  return color === "white" ? "black" : "white";
}

function randomIndex(length, random) {
  return Math.min(length - 1, Math.floor(random() * length));
}

function shuffle(values, random) {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = randomIndex(index + 1, random);
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

export function createRandomPosition(random = Math.random) {
  const board = Array.from({ length: 8 }, () => Array(8).fill(null));

  for (const color of COLORS) {
    const rankRows = color === "white" ? [6, 7] : [0, 1];
    const squares = rankRows.flatMap((row) =>
      Array.from({ length: 8 }, (_, column) => ({ row, column })),
    );
    const shuffledSquares = shuffle(squares, random);
    const types = shuffle(
      ["king", ...Array.from({ length: 15 }, () => RANDOM_TYPES[randomIndex(RANDOM_TYPES.length, random)])],
      random,
    );

    types.forEach((type, index) => {
      const { row, column } = shuffledSquares[index];
      board[row][column] = { type, color };
    });
  }

  return board;
}

function insideBoard(row, column) {
  return row >= 0 && row < 8 && column >= 0 && column < 8;
}

function addMove(moves, row, column) {
  if (insideBoard(row, column)) {
    moves.push({ row, column });
  }
}

function addSlidingMoves(board, row, column, directions, moves) {
  const piece = board[row][column];

  for (const [rowStep, columnStep] of directions) {
    let nextRow = row + rowStep;
    let nextColumn = column + columnStep;

    while (insideBoard(nextRow, nextColumn)) {
      const target = board[nextRow][nextColumn];
      if (!target) {
        moves.push({ row: nextRow, column: nextColumn });
      } else {
        if (target.color !== piece.color) {
          moves.push({ row: nextRow, column: nextColumn });
        }
        break;
      }
      nextRow += rowStep;
      nextColumn += columnStep;
    }
  }
}

export function getPseudoMoves(board, row, column) {
  const piece = board[row]?.[column];
  if (!piece) {
    return [];
  }

  const moves = [];
  const directions = {
    rook: [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ],
    bishop: [
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ],
    queen: [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ],
  };

  if (piece.type === "king") {
    for (let rowStep = -1; rowStep <= 1; rowStep += 1) {
      for (let columnStep = -1; columnStep <= 1; columnStep += 1) {
        if (rowStep || columnStep) {
          const nextRow = row + rowStep;
          const nextColumn = column + columnStep;
          if (insideBoard(nextRow, nextColumn)) {
            const target = board[nextRow][nextColumn];
            if (!target || target.color !== piece.color) {
              addMove(moves, nextRow, nextColumn);
            }
          }
        }
      }
    }
  }

  if (piece.type === "knight") {
    for (const [rowStep, columnStep] of [
      [-2, -1],
      [-2, 1],
      [-1, -2],
      [-1, 2],
      [1, -2],
      [1, 2],
      [2, -1],
      [2, 1],
    ]) {
      const nextRow = row + rowStep;
      const nextColumn = column + columnStep;
      if (insideBoard(nextRow, nextColumn)) {
        const target = board[nextRow][nextColumn];
        if (!target || target.color !== piece.color) {
          addMove(moves, nextRow, nextColumn);
        }
      }
    }
  }

  if (directions[piece.type]) {
    addSlidingMoves(board, row, column, directions[piece.type], moves);
  }

  if (piece.type === "pawn") {
    const direction = piece.color === "white" ? -1 : 1;
    const startingRow = piece.color === "white" ? 6 : 1;
    const oneStepRow = row + direction;

    if (insideBoard(oneStepRow, column) && !board[oneStepRow][column]) {
      addMove(moves, oneStepRow, column);
      const twoStepRow = row + direction * 2;
      if (
        row === startingRow &&
        insideBoard(twoStepRow, column) &&
        !board[twoStepRow][column]
      ) {
        addMove(moves, twoStepRow, column);
      }
    }

    for (const columnStep of [-1, 1]) {
      const nextColumn = column + columnStep;
      if (insideBoard(oneStepRow, nextColumn)) {
        const target = board[oneStepRow][nextColumn];
        if (target && target.color !== piece.color) {
          addMove(moves, oneStepRow, nextColumn);
        }
      }
    }
  }

  return moves;
}

function findKing(board, color) {
  for (let row = 0; row < 8; row += 1) {
    for (let column = 0; column < 8; column += 1) {
      const piece = board[row][column];
      if (piece?.type === "king" && piece.color === color) {
        return { row, column };
      }
    }
  }
  return null;
}

function isSquareAttacked(board, row, column, attackerColor) {
  for (let sourceRow = 0; sourceRow < 8; sourceRow += 1) {
    for (let sourceColumn = 0; sourceColumn < 8; sourceColumn += 1) {
      const piece = board[sourceRow][sourceColumn];
      if (piece?.color === attackerColor) {
        if (piece.type === "pawn") {
          const direction = piece.color === "white" ? -1 : 1;
          if (
            sourceRow + direction === row &&
            Math.abs(sourceColumn - column) === 1
          ) {
            return true;
          }
          continue;
        }

        if (
          getPseudoMoves(board, sourceRow, sourceColumn).some(
            (move) => move.row === row && move.column === column,
          )
        ) {
          return true;
        }
      }
    }
  }
  return false;
}

export function isInCheck(board, color) {
  const king = findKing(board, color);
  return king ? isSquareAttacked(board, king.row, king.column, opposite(color)) : true;
}

export function applyMove(board, from, to) {
  const nextBoard = cloneBoard(board);
  const piece = nextBoard[from.row][from.column];
  nextBoard[to.row][to.column] = piece;
  nextBoard[from.row][from.column] = null;

  const finalRow = piece.color === "white" ? 0 : 7;
  if (piece.type === "pawn" && to.row === finalRow) {
    nextBoard[to.row][to.column] = { type: "queen", color: piece.color };
  }

  return nextBoard;
}

export function getLegalMoves(board, row, column) {
  const piece = board[row]?.[column];
  if (!piece) {
    return [];
  }

  return getPseudoMoves(board, row, column).filter((to) => {
    const nextBoard = applyMove(board, { row, column }, to);
    return !isInCheck(nextBoard, piece.color);
  });
}

export function getGameState(board, turn) {
  let hasMove = false;
  for (let row = 0; row < 8; row += 1) {
    for (let column = 0; column < 8; column += 1) {
      if (board[row][column]?.color === turn && getLegalMoves(board, row, column).length) {
        hasMove = true;
        break;
      }
    }
    if (hasMove) break;
  }

  const check = isInCheck(board, turn);
  if (!hasMove) {
    return check ? "checkmate" : "stalemate";
  }
  return check ? "check" : "playing";
}

export function formatSquare(row, column) {
  return `${String.fromCharCode(97 + column)}${8 - row}`;
}
