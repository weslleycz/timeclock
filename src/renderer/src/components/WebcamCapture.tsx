import { Button, Space, Typography } from 'antd'
import { CameraOutlined, ReloadOutlined } from '@ant-design/icons'
import React, { useCallback, useRef, useState } from 'react'
import Webcam from 'react-webcam'

const { Text } = Typography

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
      console.log('Captured imageSrc length:', imageSrc ? imageSrc.length : 0)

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
    <div style={{ textAlign: 'center' }}>
      <div
        style={{
          position: 'relative',
          display: 'inline-block',
          borderRadius: 16,
          overflow: 'hidden',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)',
          background: '#000',
          marginBottom: 24
        }}
      >
        {!imgSrc ? (
          <Webcam
            audio={false}
            ref={webcamRef}
            screenshotFormat="image/jpeg"
            style={{
              width: '100%',
              maxWidth: 640,
              height: 'auto',
              display: 'block'
            }}
            videoConstraints={{ width: 1280, height: 720, facingMode: 'user' }}
          />
        ) : (
          <img
            src={imgSrc}
            alt="Capturado"
            style={{
              maxWidth: 640,
              width: '100%',
              height: 'auto',
              display: 'block'
            }}
          />
        )}
        {!imgSrc && (
          <div
            style={{
              position: 'absolute',
              bottom: 16,
              left: '50%',
              transform: 'translateX(-50%)',
              background: 'rgba(0, 0, 0, 0.6)',
              padding: '8px 16px',
              borderRadius: 8,
              color: '#fff',
              fontSize: 12
            }}
          >
            Posicione-se bem na frente da câmera
          </div>
        )}
      </div>
      <Space size="large">
        {!imgSrc ? (
          <Button
            type="primary"
            size="large"
            icon={<CameraOutlined />}
            onClick={capture}
            style={{
              height: 48,
              fontSize: 16,
              fontWeight: 600,
              borderRadius: 12,
              background: 'linear-gradient(135deg, #722ed1 0%, #9254de 100%)',
              border: 'none',
              boxShadow: '0 4px 12px rgba(114, 46, 209, 0.4)',
              padding: '0 32px'
            }}
          >
            Capturar Foto
          </Button>
        ) : (
          <Button
            size="large"
            icon={<ReloadOutlined />}
            onClick={() => setImgSrc(null)}
            style={{
              height: 48,
              fontSize: 16,
              fontWeight: 600,
              borderRadius: 12,
              padding: '0 32px'
            }}
          >
            Tentar Novamente
          </Button>
        )}
      </Space>
      {!imgSrc && (
        <div style={{ marginTop: 16 }}>
          <Text type="secondary" style={{ fontSize: 14 }}>
            Clique em "Capturar Foto" quando estiver pronto
          </Text>
        </div>
      )}
    </div>
  )
}

export default WebcamCapture
