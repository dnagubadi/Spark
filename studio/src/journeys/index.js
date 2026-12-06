// Which board plays each journey. Add a journey here once its coded framework exists.
import { changeItBoard } from "./change-it/board.js";
import { hearItBoard } from "./hear-it/board.js";
import { buildItBoard } from "./build-it/board.js";
import { exploreItBoard } from "./explore-it/board.js";

export const BOARDS = {
  "change-it": changeItBoard,
  "hear-it": hearItBoard,
  "build-it": buildItBoard,
  "explore-it": exploreItBoard,
};
