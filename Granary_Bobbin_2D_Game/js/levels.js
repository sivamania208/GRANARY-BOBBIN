/**
 * levels.js
 * Defines all 5 Rounds (Beginner to Expert) and all 20 playable Phases.
 * Each phase uses a 20x13 tile grid (40px per tile = 800x520 canvas).
 *
 * Tile Legend:
 *   '.' = Open granary floor
 *   '#' = Wooden crate (solid)
 *   'B' = Wooden barrel (solid)
 *   'S' = Stone block (solid)
 *   '^' = Floor spike trap (hazard)
 *   'P' = Bobbin spawn point
 *   'E' = Exit barn door
 *   'G' = Golden wheat grain (+100 pts)
 *   '*' = Bonus star grain (+250 pts)
 *   'K' = Golden Barn Key (unlocks sealed door)
 */

(function (global) {
  const TILE_SIZE = 40;
  const GRID_COLS = 20;
  const GRID_ROWS = 13;

  function tc(col, row) {
    return { x: col * TILE_SIZE + TILE_SIZE / 2, y: row * TILE_SIZE + TILE_SIZE / 2 };
  }

  function wp(points) {
    return points.map(([c, r]) => tc(c, r));
  }

  const ROUNDS = [
    { id: 1, name: "Beginner", subtitle: "First Steps in the Barn", badgeColor: "#52c47b", floorTint: "#c8863c" },
    { id: 2, name: "Easy", subtitle: "Crates, Barrels & Pests", badgeColor: "#ecc94b", floorTint: "#be7b34" },
    { id: 3, name: "Medium", subtitle: "Mazes & Moving Traps", badgeColor: "#ed8936", floorTint: "#b2702e" },
    { id: 4, name: "Hard", subtitle: "Complex Granary Vaults", badgeColor: "#e53e3e", floorTint: "#a26227" },
    { id: 5, name: "Expert", subtitle: "King Weevil's Sanctuary", badgeColor: "#805ad5", floorTint: "#8f5322" }
  ];

  const LEVELS = [
    // ==================== ROUND 1: BEGINNER (1–4) ====================
    {
      phase: 1,
      round: 1,
      title: "First Harvest",
      objective: "Collect 5 grains and reach the exit",
      timeLimit: 60,
      requireBonus: false,
      map: [
        "####################",
        "#..................#",
        "#...G......B.......#",
        "#..........B....G..#",
        "#..................#",
        "#..P.....G.........#",
        "#..................#",
        "#.....B............#",
        "#..........G.......#",
        "#..............G...#",
        "#..................#",
        "#.................E#",
        "####################"
      ],
      enemies: []
    },
    {
      phase: 2,
      round: 1,
      title: "Barrel Hop",
      objective: "Avoid simple obstacles & collect grains",
      timeLimit: 65,
      requireBonus: false,
      map: [
        "####################",
        "#P...#.........G...#",
        "#....#..B..........#",
        "#.G..#..B...S..S...#",
        "#.......^...S......#",
        "#..B........S..G...#",
        "#..B..#............#",
        "#.....#....^.......#",
        "#..G..#.......B....#",
        "#........S....B..G.#",
        "#.....G..S.........#",
        "#.................E#",
        "####################"
      ],
      enemies: []
    },
    {
      phase: 3,
      round: 1,
      title: "Barn Intruder",
      objective: "Collect grains while avoiding 1 enemy",
      timeLimit: 70,
      requireBonus: false,
      map: [
        "####################",
        "#P........#......G.#",
        "#...B.....#........#",
        "#...B..G.....B.....#",
        "#............B..G..#",
        "#.....S............#",
        "#..G..S......S.....#",
        "#............S.....#",
        "#......G...........#",
        "#..B.........#..G..#",
        "#..B.....*...#.....#",
        "#.................E#",
        "####################"
      ],
      enemies: [
        { type: "rat", ...tc(10, 5), speed: 88, waypoints: wp([[10, 2], [10, 10]]) }
      ]
    },
    {
      phase: 4,
      round: 1,
      title: "Beat the Clock",
      objective: "Reach the exit before time runs out!",
      timeLimit: 32,
      requireBonus: false,
      map: [
        "####################",
        "#P..G..#......G....#",
        "#####..#..##..###..#",
        "#......#..##....#..#",
        "#.######.....G..#..#",
        "#....G...B.........#",
        "###..#####..B..###.#",
        "#...........#......#",
        "#..B..####..#..G...#",
        "#..B..#.....#......#",
        "#..G..#..^.....B...#",
        "#.............B...E#",
        "####################"
      ],
      enemies: [
        { type: "rat", ...tc(8, 7), speed: 92, waypoints: wp([[4, 7], [11, 7]]) }
      ]
    },

    // ==================== ROUND 2: EASY (5–8) ====================
    {
      phase: 5,
      round: 2,
      title: "Tenfold Yield",
      objective: "Collect all 10 grains",
      timeLimit: 75,
      requireBonus: false,
      map: [
        "####################",
        "#P..G....#....G....#",
        "#........#.......G.#",
        "#..B..G..#..B......#",
        "#..B........B..S...#",
        "#......G.......S.G.#",
        "####........####...#",
        "#..G...............#",
        "#.....S..G....B....#",
        "#..G..S.......B..G.#",
        "#..................#",
        "#.................E#",
        "####################"
      ],
      enemies: [
        { type: "rat", ...tc(10, 6), speed: 95, waypoints: wp([[5, 6], [15, 6]]) }
      ]
    },
    {
      phase: 6,
      round: 2,
      title: "Patrol Watch",
      objective: "Avoid moving enemies & collect grains",
      timeLimit: 75,
      requireBonus: false,
      map: [
        "####################",
        "#P....G........G...#",
        "#..##....B.........#",
        "#..##....B...##....#",
        "#..G.........##..G.#",
        "#......S...........#",
        "#......S..*..S.....#",
        "#............S.....#",
        "#..G...B.........G.#",
        "#......B..##.......#",
        "#...G.....##...G...#",
        "#.................E#",
        "####################"
      ],
      enemies: [
        { type: "rat", ...tc(6, 3), speed: 105, waypoints: wp([[5, 2], [5, 10]]) },
        { type: "rat", ...tc(14, 9), speed: 105, waypoints: wp([[14, 2], [14, 10]]) },
        { type: "crow", ...tc(10, 5), speed: 115, vx: 115, vy: 70 }
      ]
    },
    {
      phase: 7,
      round: 2,
      title: "Timber Maze",
      objective: "Cross wooden obstacles to the exit",
      timeLimit: 80,
      requireBonus: false,
      map: [
        "####################",
        "#P.#...G..B....G...#",
        "#..#..##..B..####..#",
        "#.....#.........#..#",
        "####..#..BB..G..#..#",
        "#..G..#..^......#..#",
        "#.....####..##..#..#",
        "#..B........##.....#",
        "#..B..G..#......B..#",
        "#........#..G...B..#",
        "#..^..G..#....G....#",
        "#........#........E#",
        "####################"
      ],
      enemies: [
        { type: "rat", ...tc(11, 3), speed: 105, waypoints: wp([[7, 3], [15, 3]]) },
        { type: "rat", ...tc(7, 9), speed: 100, waypoints: wp([[3, 9], [8, 9]]) }
      ]
    },
    {
      phase: 8,
      round: 2,
      title: "Key to the Loft",
      objective: "Collect grains & Golden Key to unlock exit",
      timeLimit: 85,
      requireBonus: false,
      map: [
        "####################",
        "#P..G..#......#..K.#",
        "#......#..G...#....#",
        "#..B...#......#..G.#",
        "#..B......##.......#",
        "#......^..##..B....#",
        "####..........B....#",
        "#.....S....G.......#",
        "#..G..S.......S..G.#",
        "#.........B...S....#",
        "#..G......B......*.#",
        "#.................E#",
        "####################"
      ],
      enemies: [
        { type: "rat", ...tc(10, 3), speed: 110, waypoints: wp([[8, 2], [13, 2], [13, 5], [8, 5]]) },
        { type: "crow", ...tc(12, 9), speed: 120, vx: -110, vy: 85 }
      ]
    },

    // ==================== ROUND 3: MEDIUM (9–12) ====================
    {
      phase: 9,
      round: 3,
      title: "Silo Labyrinth",
      objective: "Collect 9 grains in the maze",
      timeLimit: 85,
      requireBonus: false,
      map: [
        "####################",
        "#P..#..G.....#...G.#",
        "#...#..####..#..#..#",
        "#.G.......#.....#..#",
        "#...####..####..#..#",
        "#......#..G..#..G..#",
        "#.###..#.....#.....#",
        "#.#G...####..####..#",
        "#.#..G....#.....#..#",
        "#.#..###..#..G..#..#",
        "#....G.......*.....#",
        "#.........#.......E#",
        "####################"
      ],
      enemies: [
        { type: "rat", ...tc(7, 5), speed: 115, waypoints: wp([[5, 5], [5, 8], [9, 8], [9, 5]]) },
        { type: "rat", ...tc(15, 6), speed: 115, waypoints: wp([[15, 2], [15, 10]]) }
      ]
    },
    {
      phase: 10,
      round: 3,
      title: "Pest Swarm",
      objective: "Avoid multiple enemies & gather grains",
      timeLimit: 85,
      requireBonus: false,
      map: [
        "####################",
        "#P.....G....G......#",
        "#..B..........B....#",
        "#..B...S..S...B..G.#",
        "#......S..S........#",
        "#..G..........G....#",
        "#......####........#",
        "#..G..........G....#",
        "#......S..S........#",
        "#..B...S..S...B..G.#",
        "#..B....G.....B....#",
        "#.................E#",
        "####################"
      ],
      enemies: [
        { type: "rat", ...tc(5, 2), speed: 125, waypoints: wp([[5, 2], [14, 2]]) },
        { type: "rat", ...tc(14, 10), speed: 125, waypoints: wp([[14, 10], [5, 10]]) },
        { type: "crow", ...tc(4, 6), speed: 130, vx: 110, vy: 95 },
        { type: "crow", ...tc(15, 6), speed: 130, vx: -110, vy: -95 }
      ]
    },
    {
      phase: 11,
      round: 3,
      title: "Whirling Blades",
      objective: "Cross moving saw traps safely",
      timeLimit: 85,
      requireBonus: false,
      map: [
        "####################",
        "#P.................#",
        "#..G...B.....B...G.#",
        "#......B.....B.....#",
        "#..S......G......S.#",
        "#..S.............S.#",
        "#.....G.......G....#",
        "#..S.............S.#",
        "#..S......G......S.#",
        "#......B.....B.....#",
        "#..G...B..*..B...G.#",
        "#.................E#",
        "####################"
      ],
      enemies: [
        { type: "movingTrap", ...tc(5, 3), speed: 135, waypoints: wp([[2, 3], [17, 3]]) },
        { type: "movingTrap", ...tc(14, 6), speed: 145, waypoints: wp([[17, 6], [2, 6]]) },
        { type: "movingTrap", ...tc(6, 9), speed: 135, waypoints: wp([[2, 9], [17, 9]]) },
        { type: "rat", ...tc(10, 5), speed: 110, waypoints: wp([[10, 2], [10, 10]]) }
      ]
    },
    {
      phase: 12,
      round: 3,
      title: "Grand Harvest",
      objective: "Complete the 12-grain collection challenge",
      timeLimit: 90,
      requireBonus: false,
      map: [
        "####################",
        "#P..G....#....G....#",
        "#..B..G..#..G...B..#",
        "#..B............B..#",
        "#.....S..G...S.....#",
        "#..G..S......S..G..#",
        "#........##........#",
        "#..G..S......S..G..#",
        "#.....S..G...S.....#",
        "#..B.....*......B..#",
        "#..B..G..#...G..B..#",
        "#........#........E#",
        "####################"
      ],
      enemies: [
        { type: "movingTrap", ...tc(9, 3), speed: 130, waypoints: wp([[4, 3], [15, 3]]) },
        { type: "movingTrap", ...tc(9, 9), speed: 130, waypoints: wp([[15, 9], [4, 9]]) },
        { type: "rat", ...tc(4, 6), speed: 120, waypoints: wp([[2, 6], [7, 6]]) },
        { type: "crow", ...tc(15, 6), speed: 135, vx: -120, vy: 90 }
      ]
    },

    // ==================== ROUND 4: HARD (13–16) ====================
    {
      phase: 13,
      round: 4,
      title: "Twin Chambers",
      objective: "Navigate complex granary, grab key & grains",
      timeLimit: 95,
      requireBonus: false,
      map: [
        "####################",
        "#P..G..#.....#..K..#",
        "#..##..#..G..#..##.#",
        "#......#.....#..G..#",
        "###..###..^..###...#",
        "#..G............G..#",
        "#.....B..##..B.....#",
        "#..G..B..##..B..G..#",
        "###...#......#...###",
        "#..G..#..G...#..*..#",
        "#..^.....G......^..#",
        "#.................E#",
        "####################"
      ],
      enemies: [
        { type: "rat", ...tc(10, 5), speed: 135, waypoints: wp([[4, 5], [15, 5]]) },
        { type: "crow", ...tc(10, 9), speed: 145, vx: 120, vy: -100 },
        { type: "movingTrap", ...tc(10, 3), speed: 140, waypoints: wp([[8, 3], [12, 3]]) }
      ]
    },
    {
      phase: 14,
      round: 4,
      title: "Swift Pests",
      objective: "Outsmart faster enemies & collect grains",
      timeLimit: 85,
      requireBonus: false,
      map: [
        "####################",
        "#P....G......G.....#",
        "#..S.....##.....S..#",
        "#..S..G..##..G..S..#",
        "#..................#",
        "#....B...G....B....#",
        "#....B........B....#",
        "#.........G........#",
        "#..S..G......G..S..#",
        "#..S.....##.....S..#",
        "#.....G..##..G.....#",
        "#.................E#",
        "####################"
      ],
      enemies: [
        { type: "rat", ...tc(6, 4), speed: 165, waypoints: wp([[4, 4], [15, 4]]) },
        { type: "rat", ...tc(13, 7), speed: 165, waypoints: wp([[15, 7], [4, 7]]) },
        { type: "crow", ...tc(10, 2), speed: 165, vx: 145, vy: 110 },
        { type: "crow", ...tc(9, 10), speed: 165, vx: -145, vy: -110 }
      ]
    },
    {
      phase: 15,
      round: 4,
      title: "Secret Stash",
      objective: "Collect all 6 grains & 4 hidden bonus grains",
      timeLimit: 95,
      requireBonus: true,
      map: [
        "####################",
        "#*..#..G....G..#..*#",
        "#...#..........#...#",
        "#......B....B......#",
        "###..##B....B##..###",
        "#P...G........G....#",
        "#....S........S....#",
        "#....S.........S...#",
        "###..##......##..###",
        "#......B....B......#",
        "#*..#..G....G..#..*#",
        "#...#..........#..E#",
        "####################"
      ],
      enemies: [
        { type: "rat", ...tc(10, 3), speed: 140, waypoints: wp([[4, 2], [15, 2]]) },
        { type: "rat", ...tc(10, 9), speed: 140, waypoints: wp([[15, 10], [4, 10]]) },
        { type: "crow", ...tc(10, 6), speed: 150, vx: 130, vy: 105 }
      ]
    },
    {
      phase: 16,
      round: 4,
      title: "Gauntlet Dash",
      objective: "Timed obstacle challenge — reach exit fast!",
      timeLimit: 48,
      requireBonus: false,
      map: [
        "####################",
        "#P...#...G...#...G.#",
        "#..B.#..###..#..B..#",
        "#..B.....^......B..#",
        "#....##......##....#",
        "#..G....B..B....G..#",
        "#..###..B..B..###..#",
        "#.......^..........#",
        "#..G.#.......#..G..#",
        "#....#..###..#.....#",
        "#..^....G.......^..#",
        "#.................E#",
        "####################"
      ],
      enemies: [
        { type: "movingTrap", ...tc(4, 3), speed: 160, waypoints: wp([[2, 3], [17, 3]]) },
        { type: "movingTrap", ...tc(15, 7), speed: 160, waypoints: wp([[17, 7], [2, 7]]) },
        { type: "movingTrap", ...tc(10, 10), speed: 155, waypoints: wp([[4, 10], [15, 10]]) },
        { type: "crow", ...tc(10, 5), speed: 155, vx: 135, vy: 115 }
      ]
    },

    // ==================== ROUND 5: EXPERT (17–20) ====================
    {
      phase: 17,
      round: 5,
      title: "Master Labyrinth",
      objective: "Navigate the difficult maze & gather 10 grains",
      timeLimit: 100,
      requireBonus: false,
      map: [
        "####################",
        "#P.#..G...#...G..#.#",
        "#..#..##..#..##..#.#",
        "#..G......#......G.#",
        "#.####..#####..###.#",
        "#....#..G...#..G...#",
        "#.##.#..##..#..##..#",
        "#.#G....#...#...#..#",
        "#.#.###.#..###..#G.#",
        "#.#..G..#..G....#..#",
        "#.......#....*.....#",
        "#....^..#.........E#",
        "####################"
      ],
      enemies: [
        { type: "movingTrap", ...tc(5, 3), speed: 150, waypoints: wp([[2, 3], [8, 3]]) },
        { type: "movingTrap", ...tc(14, 10), speed: 155, waypoints: wp([[10, 10], [17, 10]]) },
        { type: "rat", ...tc(11, 5), speed: 145, waypoints: wp([[10, 5], [16, 5], [16, 7], [10, 7]]) },
        { type: "crow", ...tc(5, 9), speed: 155, vx: 130, vy: -110 }
      ]
    },
    {
      phase: 18,
      round: 5,
      title: "Smart Stalkers",
      objective: "Evade intelligent enemies that hunt Bobbin!",
      timeLimit: 95,
      requireBonus: false,
      map: [
        "####################",
        "#P...G........G....#",
        "#..##....BB....##..#",
        "#..##..........##..#",
        "#.....G......G.....#",
        "#...S....##....S...#",
        "#...S....##....S...#",
        "#.....G......G.....#",
        "#..##..........##..#",
        "#..##....BB....##..#",
        "#....G........G...*#",
        "#.................E#",
        "####################"
      ],
      enemies: [
        { type: "stalker", ...tc(16, 2), speed: 122 },
        { type: "stalker", ...tc(16, 10), speed: 122 },
        { type: "stalker", ...tc(10, 6), speed: 118 },
        { type: "crow", ...tc(6, 6), speed: 155, vx: 130, vy: 115 }
      ]
    },
    {
      phase: 19,
      round: 5,
      title: "Final Trial",
      objective: "Complete the final 14-grain collection challenge",
      timeLimit: 105,
      requireBonus: false,
      map: [
        "####################",
        "#P..G....#....G...*#",
        "#..B..G..#..G...B..#",
        "#..B.....^......B..#",
        "#....S...G....S....#",
        "#..G.S........S.G..#",
        "#........##........#",
        "#..G.S........S.G..#",
        "#....S...G....S....#",
        "#..B.....^......B..#",
        "#..B..G..#..G...B..#",
        "#*....G..#......G.E#",
        "####################"
      ],
      enemies: [
        { type: "stalker", ...tc(16, 5), speed: 128 },
        { type: "stalker", ...tc(5, 9), speed: 128 },
        { type: "movingTrap", ...tc(10, 3), speed: 165, waypoints: wp([[4, 3], [15, 3]]) },
        { type: "movingTrap", ...tc(10, 9), speed: 165, waypoints: wp([[15, 9], [4, 9]]) },
        { type: "crow", ...tc(10, 6), speed: 165, vx: 140, vy: 120 }
      ]
    },
    {
      phase: 20,
      round: 5,
      title: "King Weevil's Vault",
      objective: "Defeat King Weevil (Space x5), grab 8 grains & escape!",
      timeLimit: 120,
      requireBonus: false,
      hasBoss: true,
      map: [
        "####################",
        "#P..G..........G...#",
        "#..................#",
        "#...S..........S...#",
        "#.......G..G.......#",
        "#..................#",
        "#...B..........B...#",
        "#.......G..G.......#",
        "#..................#",
        "#...S..........S...#",
        "#...G......*...G...#",
        "#.................E#",
        "####################"
      ],
      enemies: [
        { type: "boss", ...tc(11, 6), speed: 118, hp: 5 },
        { type: "movingTrap", ...tc(10, 2), speed: 150, waypoints: wp([[4, 2], [15, 2]]) }
      ]
    }
  ];

  global.GRANARY_TILE_SIZE = TILE_SIZE;
  global.GRANARY_GRID_COLS = GRID_COLS;
  global.GRANARY_GRID_ROWS = GRID_ROWS;
  global.GRANARY_ROUNDS = ROUNDS;
  global.GRANARY_LEVELS = LEVELS;
})(window);
