import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import { useChartDimensions } from "./hooks/useChartDimensions";

const chartSettings = {
  marginBottom: 20,
  marginLeft: 20,
  marginTop: 20,
  marginRight: 20,
  width: 800,
  height: 600,
};

const BAR_WIDTH = 23.6 *2;
const BAR_HEIGHT = 2.5 * 2;
const XLIMIT = 100;
const YLIMIT = 100;

interface Player {
  id: number;
  team: number;
  x: number;
  y: number;
}

interface Ball {
  x: number;
  y: number;
}

interface Frame {
  time: number;
  ball: Ball;
  players: Player[];
}

const INNER_RADIUS = 8;
const OUTER_RADIUS = 12;

function MovingBars({ parameters }: { parameters: any }) {
  const [ref, dms] = useChartDimensions(chartSettings);

  const [frames, setFrames] = useState<Frame[]>([]);
  const [currentFrameIndex, setCurrentFrameIndex] = useState(0);
  const barLengths = parameters.barLength;
  // ----------------------------
  // Load trajectory
  // ----------------------------
  useEffect(() => {
    const url = `/motionStudy/assets/trajectories/${parameters.trajectoryFile}`;

    console.log("Loading trajectory from:", url);
    fetch(url)
      .then((response) => response.json())
      .then((data: Frame[]) => {
        // console.log("Number of frames:", data.length);
        // console.log("First frame:", data[0]);
        setFrames(data);
      })
      .catch((err) => {
        console.error("Could not load trajectory:", err);
      });
  }, [parameters.trajectoryFile]);

  // ----------------------------
  // Start animation
  // ----------------------------
  useEffect(() => {
    if (frames.length === 0) return;
    
    let index = 0;

    const timer = setInterval(() => {
      setCurrentFrameIndex(index);

      index++;

      if (index >= frames.length) {
        clearInterval(timer);
      }
    }, 40); // 25 FPS

    return () => clearInterval(timer);

  }, [frames]);

  if (frames.length === 0) {
    return (
      <div ref={ref}>
        Loading trajectory...
      </div>
    );
  }


  const currentFrame = frames[currentFrameIndex];

  // ----------------------------
  // Find the two selected players
  // ----------------------------
  const player1 = currentFrame.players.find(
    (p) => p.id === parameters.playerIds[0]
  );

  const player2 = currentFrame.players.find(
    (p) => p.id === parameters.playerIds[1]
  );

  const player3 = currentFrame.players.find(
    (p) => p.id === parameters.playerIds[2]
  );

  const createArc = (value: number) =>
  d3.arc()({
    innerRadius: INNER_RADIUS,
    outerRadius: OUTER_RADIUS,
    startAngle: 0,
    endAngle: value * 2 * Math.PI,
  });
  // ----------------------------
  // Court scales
  // NBA tracking coordinates:
  // x = 0-50 ft
  // y = 0-94 ft
  // ----------------------------
  const xScale = d3
    .scaleLinear()
    .domain([0, XLIMIT])
    .range([0, dms.boundedWidth]);

  const yScale = d3
    .scaleLinear()
    .domain([0, YLIMIT])
    .range([dms.boundedHeight, 0]);

  return (
    <div
      className="Chart__wrapper"
      ref={ref}
      style={{ height: chartSettings.height }}
    >
      <svg width={dms.width} height={dms.height}>
        <g
          transform={`translate(${dms.marginLeft},${dms.marginTop})`}
        >
          {/* Background */}
          <rect
            width={dms.boundedWidth}
            height={dms.boundedHeight}
            fill="white"
            stroke="lightgray"
          />
          {/* Player 1*/}
          {player1 && (
            <g transform={`translate(${xScale(player1.x)},${yScale(player1.y)})`}>
              <path
                d={createArc(1)}
                fill="#C3C1C1"
              />
              <path
                d={createArc(barLengths[0])}
                fill="#E90738"
              />
            </g>
          )}
          {/* Player 2 */}
          {player2 && (
            <g transform={`translate(${xScale(player2.x)},${yScale(player2.y)})`}>
              <path
                d={createArc(1)}
                fill="#C3C1C1"
              />
              <path
                d={createArc(barLengths[1])}
                fill="#E90738"
              />
            </g>
          )}
          {/* Player 3 bg*/}
          {player3 && (
            <g transform={`translate(${xScale(player3.x)},${yScale(player3.y)})`}>
              <path
                d={createArc(1)}
                fill="#C3C1C1"
              />
              <path
                d={createArc(barLengths[2])}
                fill="#E90738"
              />
            </g>
          )}
        </g>
      </svg>
    </div>
  );
}

export default MovingBars;