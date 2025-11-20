import React, { useRef, useCallback, useState } from 'react'
import Webcam from 'react-webcam'

interface WebcamCaptureProps {
  onCapture: (imageSrc: string) => void
}

const WebcamCapture: React.FC<WebcamCaptureProps> = ({ onCapture }) => {
  const webcamRef = useRef<Webcam>(null)
  const [imgSrc, setImgSrc] = useState<string | null>(null)

  const capture = useCallback(() => {
    if (webcamRef.current) {
      const imageSrc = webcamRef.current.getScreenshot()
      if (imageSrc) {
        setImgSrc(imageSrc)
        onCapture(imageSrc)
      }
    }
  }, [webcamRef, onCapture])

  return (
    <div className="text-center mb-3">
      {!imgSrc ? (
        <Webcam
          audio={false}
          ref={webcamRef}
          screenshotFormat="image/jpeg"
          width={400}
          height={300}
          videoConstraints={{ width: 400, height: 300, facingMode: "user" }}
        />
      ) : (
        <img src={imgSrc} alt="Captured" width={400} height={300} className="img-fluid" />
      )}
      <div className="mt-3">
        {!imgSrc ? (
          <button className="btn btn-primary" onClick={capture}>
            Capturar Foto
          </button>
        ) : (
          <button className="btn btn-secondary" onClick={() => setImgSrc(null)}>
            Tentar Novamente
          </button>
        )}
      </div>
    </div>
  )
}

export default WebcamCapture
