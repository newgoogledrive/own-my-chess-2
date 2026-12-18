import test from "node:test";
import assert from "node:assert/strict";

import {
  applyMove,
  createRandomPosition,
  getGameState,
  getLegalMoves,
  isInCheck,
} from "../src/chess.js";

test("creates 16 pieces per side with one king each", () => {
  const board = createRandomPosition(() => 0.25);
  const counts = { white: 0, black: 0 };
  const kings = { white: 0, black: 0 };

  board.forEach((row) => {
    row.forEach((piece) => {
      if (piece) {
        counts[piece.color] += 1;
        if (piece.type === "king") kings[piece.color] += 1;
      }
    });
  });

  assert.deepEqual(counts, { white: 16, black: 16 });
  assert.deepEqual(kings, { white: 1, black: 1 });
});

test("pieces only appear on the first two ranks", () => {
  const board = createRandomPosition(() => 0.75);

  board.forEach((row, rowIndex) => {
    row.forEach((piece) => {
      if (piece) assert.ok(rowIndex <= 1 || rowIndex >= 6);
    });
  });
});

test("finds normal rook moves and blocks at friendly pieces", () => {
  const board = Array.from({ length: 8 }, () => Array(8).fill(null));
  board[7][0] = { type: "king", color: "white" };
  board[4][4] = { type: "rook", color: "white" };
  board[4][6] = { type: "rook", color: "white" };
  board[2][4] = { type: "pawn", color: "black" };

  const moves = getLegalMoves(board, 4, 4);
  assert.ok(moves.some((move) => move.row === 4 && move.column === 5));
  assert.ok(moves.some((move) => move.row === 2 && move.column === 4));
  assert.ok(!moves.some((move) => move.row === 4 && move.column === 6));
  assert.ok(!moves.some((move) => move.row === 1 && move.column === 4));
});

test("promotes a pawn to a queen", () => {
  const board = Array.from({ length: 8 }, () => Array(8).fill(null));
  board[1][2] = { type: "pawn", color: "white" };
  const next = applyMove(board, { row: 1, column: 2 }, { row: 0, column: 2 });
  assert.equal(next[0][2].type, "queen");
});

test("detects check and checkmate", () => {
  const board = Array.from({ length: 8 }, () => Array(8).fill(null));
  board[7][0] = { type: "king", color: "white" };
  board[7][2] = { type: "king", color: "black" };
  board[6][0] = { type: "rook", color: "black" };
  board[6][1] = { type: "rook", color: "black" };

  assert.equal(isInCheck(board, "white"), true);
  assert.equal(getGameState(board, "white"), "checkmate");
});
