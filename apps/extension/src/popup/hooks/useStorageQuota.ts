import { useEffect, useState } from 'react';
import { sendMessage } from '../lib/sendMessage';

export function useStorageQuota() {
  const [warning, setWarning] = useState(false);
  const [fraction, setFraction] = useState(0);

  useEffect(() => {
    sendMessage<{ usage: number; quota: number; fraction: number; warning: boolean }>({
      type: 'MSG_GET_STORAGE_QUOTA',
      payload: {},
    })
      .then((d) => {
        setWarning(d.warning);
        setFraction(d.fraction);
      })
      .catch(() => {});
  }, []);

  return { warning, fraction };
}