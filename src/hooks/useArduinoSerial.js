
import { useCallback, useRef, useState } from 'react';

export function useArduinoSerial() {
  const portRef = useRef(null);
  const readerRef = useRef(null);
  const readingRef = useRef(false);

  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState('');
  const [readings, setReadings] = useState({
    mq135: null,
    mq2: null,
    lastUpdated: null,
  });

  const parseLine = useCallback((line) => {
    const match = line.match(
      /MQ-135\s*\(Air Quality\):\s*(\d+)\s*\|\s*MQ-2\s*\(Smoke\/Gas\):\s*(\d+)/i
    );

    if (!match) return;

    setReadings({
      mq135: Number(match[1]),
      mq2: Number(match[2]),
      lastUpdated: new Date(),
    });
  }, []);

  const connect = useCallback(async () => {
    if (!('serial' in navigator)) {
      setError('Web Serial is not supported. Use Chrome or Edge on desktop.');
      return;
    }

    try {
      setConnecting(true);
      setError('');

      // Browser displays the serial-port selection dialog.
      const port = await navigator.serial.requestPort();

      await port.open({ baudRate: 9600 });

      portRef.current = port;
      setConnected(true);
      readingRef.current = true;

      const reader = port.readable.getReader();
      readerRef.current = reader;

      const decoder = new TextDecoder();
      let buffer = '';

      while (readingRef.current) {
        const { value, done } = await reader.read();

        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() || '';

        lines.forEach(parseLine);
      }
    } catch (err) {
      if (err.name !== 'NotFoundError' && err.name !== 'AbortError') {
        setError(err.message || 'Unable to connect to Arduino.');
      }
    } finally {
      readingRef.current = false;
      setConnected(false);

      if (readerRef.current) {
        try {
          readerRef.current.releaseLock();
        } catch {
          // Reader may already be released.
        }
        readerRef.current = null;
      }

      const port = portRef.current;
      portRef.current = null;

      if (port) {
        try {
          await port.close();
        } catch {
          // Port may already be closed.
        }
      }

      setConnecting(false);
    }
  }, [parseLine]);

  const disconnect = useCallback(async () => {
    readingRef.current = false;

    if (readerRef.current) {
      try {
        await readerRef.current.cancel();
      } catch {
        // Reader may already be closed.
      }
    }
  }, []);

  return {
    connected,
    connecting,
    error,
    readings,
    connect,
    disconnect,
  };
}
