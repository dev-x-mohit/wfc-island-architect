# WFC Island Architect

A standalone, zero-dependency 2D isometric cartography game powered by **Wave Function Collapse (WFC)** with Shannon Entropy minimum selection and AC-3 constraint propagation.

## Algorithm & Complexity

For a grid of $N \times N = V$ tiles and $K = 6$ biomes (`Deep Ocean`, `Shallows`, `Sand`, `Forest`, `Highland`, `Village`):

- **Shannon Entropy Selection**: Each uncollapsed cell $c$ evaluates
  $$H(c) = \ln\left(\sum_{s \in S_c} w_s\right) - \frac{\sum_{s \in S_c} w_s \ln(w_s)}{\sum_{s \in S_c} w_s}$$
  with deterministic seeded tie-breaking jitter. Selecting the minimum-entropy cell takes $O(V \cdot K)$ per step.
- **Constraint Propagation (AC-3 / BFS Wavefront)**: Collapsing a cell propagates symmetric adjacency constraints across 4-connected neighbors via a deduplicated queue. Each cell's state set can shrink at most $K$ times, giving $O(V \cdot K^2)$ worst-case propagation per collapse (typically $O(K^2)$ locally).
- **Space Complexity**: $O(V \cdot K)$ for the grid superposition states, plus $O(H \cdot V \cdot K)$ for the bounded undo history stack ($H \le 120$).

## Features

- **Isometric Cartography Canvas**: 3D-extruded isometric tiles with elevation, animated water ripples, procedural pine forests, snow-capped highlands, terracotta villages, and particle bursts.
- **Interactive WFC Controls**: Step one lowest-entropy tile at a time, run Auto-Collapse at variable speed, or manually force any biome on uncollapsed tiles.
- **Entropy Overlay & Telemetry HUD**: Live Shannon entropy readouts, propagation queue depth, contradiction tracking, biome distribution bars, and undo support.
- **Zero External Assets**: All graphics rendered via HTML5 Canvas/SVG and all sound effects synthesized via the Web Audio API.

## Controls

| Input | Action |
| :--- | :--- |
| **Left Click** | Collapse hovered tile (Weighted or selected Biome brush) |
| `Space` | Step (collapse single lowest-entropy tile) |
| `A` | Toggle Auto-Collapse |
| `0` – `6` | Select Weighted (`0`) or Biome Brush (`1`–`6`) |
| `Arrows` / `W`/`S`/`D` | Move keyboard tile cursor |
| `Enter` | Collapse tile at keyboard cursor |
| `E` | Toggle Entropy Overlay |
| `Z` | Undo last collapse |
| `R` / `X` | New Random Seed / Reset current seed |
| `M` | Mute / Unmute synthesized audio |

## How to Run Locally

Open `index.html` directly in any modern browser, or serve the folder with any static HTTP server:

```bash
npx serve .
# or
python -m http.server 8080
```
