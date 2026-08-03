import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import { useChartDimensions } from "./hooks/useChartDimensions";

const chartSettings = {
  marginBottom: 0,
  marginLeft: 0,
  marginTop: 0,
  marginRight: 0,
  width: 1920,
  height: 1080,

};


const BAR_WIDTH = 23.6 *4;
const BAR_HEIGHT = 2.5 * 4;
const VERTICAL_BUFFER = 30;

// The following two lists determine the true percent, need to be randomized before publish the study
const REFEREN_LENGTH = [25,40,50,70,60,56,45,53, 25,40,50,70,60]
const TRUE_PERCENT = [0, 0.178, 0.261, 0.383, 0.464, 0.562, 0.682, 0.825, 0.383, 0.464, 0, 0.178, 0.261]
const FPS = 30;

interface Player {
  id: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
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

let trialIdx = -1;

function MovingBars({ parameters }: { parameters: any }) {
  
  const [ref, dms] = useChartDimensions(chartSettings);
  const hasVideo = parameters.videoFile && parameters.videoFile.trim() !== "";
  const videoUrl = hasVideo
    ? `/motionVisStudy/motionStudy/assets/videos/${parameters.videoFile}`
    : undefined;
  const videoRef = useRef<HTMLVideoElement>(null);
  const [frames, setFrames] = useState<Frame[]>([]);
  const [currentFrameIndex, setCurrentFrameIndex] = useState(0);
  const [showStimulus, setShowStimulus] = useState(true);


  const barLengths = [REFEREN_LENGTH[trialIdx], REFEREN_LENGTH[trialIdx]*TRUE_PERCENT[trialIdx]];

  const hasRun = useRef(false);

  useEffect(() => {
    if (hasRun.current) return;

    hasRun.current = true;

    trialIdx++;
    console.log(trialIdx);

  }, [parameters.trajectoryFile]);
  // ----------------------------
  // Load trajectory
  // ----------------------------
  useEffect(() => {
    //const url = `/motionVisStudy/public/motionStudy/assets/trajectories/${parameters.trajectoryFile}`;
    const url = `/motionVisStudy/motionStudy/assets/trajectories/${parameters.trajectoryFile}`;
    console.log(url)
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

  let animationId: number;
  let startTime: number;

  const updateFrame = (timestamp: number) => {
    let frameIndex: number;

    if (hasVideo && videoRef.current) {
      // Sync to video
      frameIndex = Math.min(
        Math.floor(videoRef.current.currentTime * FPS),
        frames.length - 1
      );
    } else {
      // Sync to elapsed time
      const elapsed = (timestamp - startTime) / 1000; // seconds

      frameIndex = Math.min(
        Math.floor(elapsed * FPS),
        frames.length - 1
      );
    }

    setCurrentFrameIndex(frameIndex);

    const finished =
      frameIndex >= frames.length - 1 ||
      (hasVideo && videoRef.current?.ended);

    if (finished) {
      setShowStimulus(false);
      return;
    }

    animationId = requestAnimationFrame(updateFrame);
  };

  const start = async () => {
    setShowStimulus(true);
    setCurrentFrameIndex(0);

    if (hasVideo && videoRef.current) {
      const video = videoRef.current;

      video.pause();
      video.currentTime = 0;

      await video.play();
    }

    startTime = performance.now();
    animationId = requestAnimationFrame(updateFrame);
  };

  start().catch(console.error);

  return () => {
    cancelAnimationFrame(animationId);

    if (videoRef.current) {
      videoRef.current.pause();
    }
  };
  }, [frames, hasVideo]);

  if (frames.length === 0) {
    return (
      <div ref={ref}>
        Loading trajectory...
      </div>
    );
  }

  if (!showStimulus) {
    return (
        <div
          className="Chart__wrapper"
          ref={ref}
          style={{
            width: "100%",
            aspectRatio: "16 / 9",
          }}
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
          </g>
        </svg>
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


  return (
    <div
      className="Chart__wrapper"
      ref={ref}
      style={{
        width: "100%",
        aspectRatio: "16 / 9",
        position: "relative",
        overflow: "hidden",
      }}
    >
    {/* Optional video background */}
    {hasVideo && (
      <video
        ref={videoRef}
        src={videoUrl}
        
        muted
        playsInline
        style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            objectFit: "fill",
        }}
      />
    )}

    {/* SVG layer */}
    <svg
      width="100%"
      height="100%"
      viewBox={`0 0 ${dms.width} ${dms.height}`}
      preserveAspectRatio="xMidYMid meet"
      style={{
        position: "absolute",
        inset: 0,
      }}
    >
    
      <g
        transform={`translate(${0},${0})`}
      >

        {/* Blank background only if no video */}
        {!hasVideo&&(
          <rect
            width={dms.width}
            height={dms.height}
            fill="white"
            stroke="lightgray"
          />
        )}

          {/* Player 1 bg*/}
          {player1 && (
            <rect
              x={(player1.x1+player1.x2)/2 - BAR_WIDTH / 2}
              y={player1.y1 -VERTICAL_BUFFER}
              width={BAR_WIDTH}
              height={BAR_HEIGHT}
              fill="#C3C1C1"
            />
          )}
          {player1 && (
            <rect
              x={(player1.x1+player1.x2)/2 - BAR_WIDTH / 2}
              y={player1.y1 -VERTICAL_BUFFER}
              width={barLengths[0]}
              height={BAR_HEIGHT}
              fill="#E90738"
            />
          )}
          {/* Player 2 */}


          {/* Player 2 bg*/}
          {player2 && (
            <rect
              x={(player2.x1+player2.x2)/2 - BAR_WIDTH / 2}
              y={player2.y1 - VERTICAL_BUFFER}
              width={BAR_WIDTH}
              height={BAR_HEIGHT}
              fill="#C3C1C1"
            />
          )}
          {player2 && (
            <rect
              x={(player2.x1+player2.x2)/2 - BAR_WIDTH / 2}
              y={player2.y1 - VERTICAL_BUFFER}
              width={barLengths[1]}
              height={BAR_HEIGHT}
              fill="#e41a1c"
            />
          )}
        </g>
      </svg>
    </div>
  );
}

export default MovingBars;