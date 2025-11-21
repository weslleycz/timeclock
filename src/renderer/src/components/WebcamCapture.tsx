import { Button, Card, Space } from 'antd'
import React, { useCallback, useRef, useState } from 'react'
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
      console.log(
        'Captured imageSrc (first 50 chars):',
        imageSrc ? imageSrc.substring(0, 50) + '...' : 'No imageSrc'
      )
      console.log('Captured imageSrc length:', imageSrc ? imageSrc.length : 0) // Log the length

      if (imageSrc && imageSrc.startsWith('data:image/jpeg;base64,')) {
        setImgSrc(imageSrc)
        onCapture(imageSrc)
      } else if (imageSrc) {
        console.error(
          'Captured data is not a valid JPEG base64 image:',
          imageSrc.substring(0, 100) + '...'
        )
        alert(
          'Erro: A imagem capturada não está no formato correto (JPEG). Por favor, tente novamente.'
        )
        setImgSrc(null)
      } else {
        console.error('No image data captured.')
        alert('Erro: Nenhuma imagem capturada. Por favor, tente novamente.')
        setImgSrc(null)
      }
    }
  }, [webcamRef, onCapture])

  return (
    <Card style={{ textAlign: 'center', marginTop: '16px' }}>
      {!imgSrc ? (
        <Webcam
          audio={false}
          ref={webcamRef}
          screenshotFormat="image/jpeg"
          width={400}
          height={300}
          videoConstraints={{ width: 400, height: 300, facingMode: 'user' }}
        />
      ) : (
        <img src={imgSrc} alt="Capturado" style={{ maxWidth: '100%', height: 'auto' }} />
      )}
      <div style={{ marginTop: '16px' }}>
        <Space>
          {!imgSrc ? (
            <Button type="primary" onClick={capture}>
              Capturar Foto
            </Button>
          ) : (
            <Button onClick={() => setImgSrc(null)}>Tentar Novamente</Button>
          )}
        </Space>
      </div>
    </Card>
  )
}

export default WebcamCapture
