import { useState } from 'react';
import { ChevronRight, Download, Share, Smartphone, WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Modal } from './Modal';

interface InstallGuideModalProps {
  open: boolean;
  isIOS: boolean;
  onClose: () => void;
}

function InstallGuideModal({ open, isIOS, onClose }: InstallGuideModalProps) {
  return (
    <Modal
      open={open}
      title={isIOS ? 'Instalar no iPhone / iPad' : 'Instalar o Bolso'}
      onClose={onClose}
    >
      <div className="flex flex-col gap-4">
        {isIOS ? (
          <ol className="flex flex-col gap-3 text-sm text-on-surface-variant leading-relaxed">
            <li className="flex items-start gap-3">
              <span className="w-6 h-6 rounded-full bg-surface-variant text-primary text-xs font-bold inline-flex items-center justify-center shrink-0 mt-0.5">
                1
              </span>
              <span>
                Toque no botão <strong className="text-on-surface">Compartilhar</strong>{' '}
                <Share className="inline w-4 h-4 -mt-0.5 text-primary" aria-hidden="true" /> na
                barra do Safari.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="w-6 h-6 rounded-full bg-surface-variant text-primary text-xs font-bold inline-flex items-center justify-center shrink-0 mt-0.5">
                2
              </span>
              <span>
                Role as opções e toque em{' '}
                <strong className="text-on-surface">Adicionar à Tela de Início</strong>.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="w-6 h-6 rounded-full bg-surface-variant text-primary text-xs font-bold inline-flex items-center justify-center shrink-0 mt-0.5">
                3
              </span>
              <span>
                Confirme em <strong className="text-on-surface">Adicionar</strong> para abrir o
                Bolso como aplicativo.
              </span>
            </li>
          </ol>
        ) : (
          <ol className="flex flex-col gap-3 text-sm text-on-surface-variant leading-relaxed">
            <li className="flex items-start gap-3">
              <span className="w-6 h-6 rounded-full bg-surface-variant text-primary text-xs font-bold inline-flex items-center justify-center shrink-0 mt-0.5">
                1
              </span>
              <span>
                Abra o menu do navegador (ícone de três pontos ou barra de endereço) e procure{' '}
                <strong className="text-on-surface">Instalar aplicativo</strong> ou{' '}
                <strong className="text-on-surface">Adicionar à tela inicial</strong>.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="w-6 h-6 rounded-full bg-surface-variant text-primary text-xs font-bold inline-flex items-center justify-center shrink-0 mt-0.5">
                2
              </span>
              <span>
                No Chrome ou Edge em computador, o ícone de instalação também aparece no canto
                direito da barra de endereço.
              </span>
            </li>
          </ol>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full px-5 py-3 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors cursor-pointer"
        >
          Entendi
        </button>
      </div>
    </Modal>
  );
}

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);

  if (isInstalled || (!isInstallable && !isIOS)) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (isInstallable) {
            void install();
          } else {
            setGuideOpen(true);
          }
        }}
        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-surface-variant text-primary text-xs font-semibold hover:bg-primary/15 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
      >
        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{isIOS && !isInstallable ? 'Instalar no iOS' : 'Instalar aplicativo'}</span>
      </button>

      <InstallGuideModal
        open={guideOpen}
        isIOS={isIOS}
        onClose={() => setGuideOpen(false)}
      />
    </>
  );
}

export function PWAInstallSettingsRow() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else {
      setGuideOpen(true);
    }
  };

  return (
    <li>
      <button
        type="button"
        onClick={handleClick}
        className="w-full px-3 py-3 flex items-center justify-between gap-3 rounded-xl hover:bg-surface-container-low transition-colors text-left cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-surface-variant text-primary inline-flex items-center justify-center shrink-0">
            {isInstallable ? (
              <Download className="w-[18px] h-[18px]" aria-hidden="true" />
            ) : (
              <Smartphone className="w-[18px] h-[18px]" aria-hidden="true" />
            )}
          </span>
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-semibold text-on-surface">Instalar aplicativo</span>
            <span className="text-xs text-on-surface-variant">
              {isInstallable
                ? 'Adicionar à tela inicial agora'
                : isIOS
                ? 'Ver passo a passo no Safari'
                : 'Ver como instalar neste navegador'}
            </span>
          </div>
        </div>
        <ChevronRight className="w-[18px] h-[18px] text-on-surface-variant shrink-0" aria-hidden="true" />
      </button>

      <InstallGuideModal
        open={guideOpen}
        isIOS={isIOS}
        onClose={() => setGuideOpen(false)}
      />
    </li>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-4 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary text-on-secondary text-xs font-semibold shadow-lg whitespace-nowrap max-w-[92vw]"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span className="truncate">Modo offline — dados locais disponíveis</span>
    </div>
  );
}
