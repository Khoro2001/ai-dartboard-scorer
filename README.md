# DartVision: AI dart scoring from a webcam

**Point a USB webcam on a tripod at a steel-tip dartboard and DartVision scores every dart by itself: 501, 301 or Cricket, for up to six players, with checkout suggestions, bust rules and a history of every game.**

It runs entirely in the browser. Nothing is installed and no video leaves the computer.

🔗 **Live app:** https://khoro2001.github.io/ai-dartboard-scorer/

Open it on a laptop with a webcam to score a real board, or pick **Simulated board** to try it without one.

![Scoring a real board from a webcam](images/webcam-scoring.png)

---

## How it scores a dart

| Step | What happens |
|---|---|
| 1. Find the board | The app finds the board by itself when the camera starts (or when you press **Find board automatically**); see *Finding the board* below. It then works out a perspective transform (homography) between the camera image and a flat, regulation-size board, and draws the board's wires over the video so you can check them. You can drag the four yellow points to fine-tune, or tap the four points yourself. The calibration is saved per camera. |
| 2. Watch for a throw | About ten times a second the frame is shrunk, turned to greyscale and smoothed. When the picture changes and then holds still for half a second, a dart has landed. |
| 3. Find the new dart | The settled frame is compared with the frame from before the throw. Strong changes start a region and weaker ones extend it, so the thin barrel stays attached to the flight. The largest region is the new dart; anything larger than a dart (a hand, a person walking past) is ignored until it moves away. |
| 4. Find the tip | With the camera in front of the board the flight sits above the barrel, so the tip is the lowest part of the region. |
| 5. Score it | The tip goes through the homography to millimetres on the board, and the score comes from the regulation geometry: bull 6.35 mm, outer bull 15.9 mm, treble 99 to 107 mm, double 162 to 170 mm, and 20 sectors of 18°. |

### Finding the board

1. Pixels that are strongly red or strongly green are picked out. Red and green are grouped separately, because neighbouring ring segments alternate colours. Only thin, ring-sized pieces are kept, so a red box or a green wall behind the board is ignored.
2. Along rays from a candidate centre, the app looks for a treble-ring piece and a double-ring piece whose outer edges are 170 / 107 ≈ 1.59 times apart. Every regulation board has that ratio, and background objects almost never do. The centre where the most rays agree wins.
3. An ellipse is fitted to the outer edge of the double ring, with outliers (darts, flights, glare) trimmed, and the fit is repeated from the new centre.
4. The board's turn is read from the colour pattern of the double and treble rings: the 20 is red on a standard board.
5. The app reports how sure it is. When it is unsure, it opens the adjust view and asks you to check the points.

Tested on 12 photos from the dataset: the board is found correctly in 11, including photos with red objects behind the board and darts in it, and the twelfth (a dim board) is reported as uncertain.

After calibration, you pull your darts and press **Next player** (or Space), and the app takes a fresh picture of the empty board.

If a dart is misread, tap it to correct it, or enter darts by hand with the keypad.

## Games and rules

- **501 and 301:** double-out (optional), busts below zero, on 1, or on a finish that is not a double, with the score reset to where the turn began. Checkout routes are suggested from 170 down to 2, using the darts left in the turn.
- **Cricket:** 15 to 20 and the bull, three marks to close, points on numbers you have closed and your opponents have not, and a win once everything is closed with the most points.
- **History:** each finished game is saved in the browser with each player's 3-dart average, best turn and darts thrown, plus totals per player.

## Setting up the camera

The detector is tuned for a webcam on a tripod 1 to 1.5 m in front of the board, at or slightly above the bull, with the whole board in the picture and steady lighting. When the app lists your cameras it picks the USB webcam over a laptop's built-in one.

## The dataset

`dataset/` holds the labelled photos from the first version of this project: 507 images of the board (450 train, 40 validation) annotated in YOLO format with 57 classes, one for each scoring region (for example `triple_20`, `double_16`, `bullseye`, `miss`). It is exported from Roboflow (CC BY 4.0) and kept here for training an object-detection model. The live app scores with calibration and frame comparison instead, because that needs no training and works on any regulation board.

## Tests

18 automated tests run on every push (GitHub Actions):
- every sector, ring and wire edge of the board geometry
- the calibration maths
- board finding on 12 real photos from the dataset, against hand-measured positions
- 501/301 busts, double-out, undo and checkouts, and Cricket marks and points
- the detector, on synthetic frames: a new dart, a second dart with the first still in the board, a hand in front of the board, and a board that settles unchanged

The full pipeline was also checked in a browser with a webcam stream made from a photo in the dataset: after calibration, a dart added to the picture was scored as T20.

## Tech stack

| Area | Tools |
|---|---|
| Interface | React 18, Vite, plain CSS |
| Camera | WebRTC `getUserMedia`, camera selection with `enumerateDevices` |
| Computer vision | Written from scratch in JavaScript: greyscale and blur, frame differencing with motion settling, two-threshold region growing, connected components, 4-point homography |
| Game logic | Pure functions (every action returns a new game state), which makes undo and corrections simple |
| Tests and CI | Vitest, GitHub Actions |
| Hosting | GitHub Pages |

## Folder structure

```
ai-dartboard-scorer/
├── src/
│   ├── lib/
│   │   ├── board.js        # board geometry, scoring, wire overlay
│   │   ├── autodetect.js   # finds the board in a frame
│   │   ├── homography.js   # calibration maths
│   │   ├── detector.js     # dart detection from camera frames
│   │   ├── games.js        # 501, 301, Cricket, checkouts, undo
│   │   └── simulator.js    # drawn board used as a pretend camera
│   ├── components/
│   │   ├── CameraView.jsx  # camera, calibration, detection loop
│   │   └── Keypad.jsx      # manual entry and corrections
│   ├── App.jsx             # setup, scoreboard and history screens
│   └── styles.css
├── tests/                  # board, game and detector tests
├── dataset/                # 507 labelled board photos (YOLO format)
├── docs/                   # built app served by GitHub Pages
├── images/                 # screenshots for this README
└── .github/workflows/ci.yml
```
