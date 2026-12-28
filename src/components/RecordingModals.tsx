import { useState } from 'react';
import type { MicErrorInfo } from '../hooks/useRecorder';
import { AlertIcon, CloseIcon, HeadphonesIcon, MicIcon } from './Icons';

interface EarphoneTipModalProps {
  open: boolean;
  defaultAutoOff: boolean;
  onCancel: () => void;
  onConfirm: (autoTurnOffDanso: boolean, skipNextTime: boolean) => void;
}

export function EarphoneTipModal({
  open,
  defaultAutoOff,
  onCancel,
  onConfirm,
}: EarphoneTipModalProps) {
  const [autoOff, setAutoOff] = useState(defaultAutoOff);
  const [skipNext, setSkipNext] = useState(false);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2E2A25]/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="earphone-modal-title"
    >
      <div className="card-hanji w-full max-w-[490px] rounded-[26px] p-6 flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-12 h-12 rounded-2xl bg-[#E4F3EC] border-2 border-[#2F8F6B] text-[#1E664B] inline-flex items-center justify-center shrink-0">
              <HeadphonesIcon className="w-6 h-6" />
            </span>
            <div>
              <h2 id="earphone-modal-title" className="font-display text-[22px] text-[#2E2A25]">
                이어폰 착용 안내
              </h2>
              <p className="text-[13px] font-bold text-[#6E6355]">녹음 전 잠시만 확인해 주세요</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="닫기"
            className="w-10 h-10 rounded-full bg-[#FAF5EA] border border-[#E3D7C3] inline-flex items-center justify-center cursor-pointer"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        <p className="rounded-2xl bg-[#FAF5EA] border border-[#E3D7C3] p-4 text-[14.5px] leading-relaxed text-[#2E2A25]">
          이어폰을 끼고 녹음하면 스피커 반주가 섞이지 않고 <strong>내 단소 소리만</strong> 깔끔하게
          담겨요. 녹음 파일은 서버로 보내지 않고 이 기기 브라우저 안에만 잠깐 저장됩니다.
        </p>

        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2.5 text-[14px] font-bold text-[#2E2A25] cursor-pointer min-h-[36px]">
            <input
              type="checkbox"
              checked={autoOff}
              onChange={(e) => setAutoOff(e.target.checked)}
              className="w-5 h-5 accent-[#2F8F6B]"
            />
            <span>녹음 시작 시 단소 OFF(내 차례!)로 자동 전환</span>
          </label>
          <label className="flex items-center gap-2.5 text-[14px] font-bold text-[#6E6355] cursor-pointer min-h-[36px]">
            <input
              type="checkbox"
              checked={skipNext}
              onChange={(e) => setSkipNext(e.target.checked)}
              className="w-5 h-5 accent-[#2F8F6B]"
            />
            <span>다음부터 이 안내 보지 않기</span>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="btn-3d-surface min-h-[48px] rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] font-bold text-[15px] text-[#5D5244] cursor-pointer"
          >
            취소
          </button>
          <button
            type="button"
            onClick={() => onConfirm(autoOff, skipNext)}
            className="btn-3d-coral min-h-[48px] rounded-full bg-[#E05D5D] border-2 border-[#A83232] font-bold text-[15px] text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <MicIcon className="w-4.5 h-4.5" />
            <span>녹음 시작하기</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface MicErrorModalProps {
  error: MicErrorInfo | null;
  onClose: () => void;
}

export function MicErrorModal({ error, onClose }: MicErrorModalProps) {
  if (!error) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2E2A25]/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mic-err-title"
    >
      <div className="card-hanji w-full max-w-[460px] rounded-[26px] p-6 flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <span className="w-12 h-12 rounded-2xl bg-[#FCEAEA] border-2 border-[#E05D5D] text-[#A83232] inline-flex items-center justify-center shrink-0">
            <AlertIcon className="w-6 h-6" />
          </span>
          <h2 id="mic-err-title" className="font-display text-[21px] text-[#2E2A25]">
            {error.title}
          </h2>
        </div>

        <p className="rounded-2xl bg-[#FAF5EA] border border-[#E3D7C3] p-4 text-[14.5px] leading-relaxed text-[#2E2A25]">
          {error.message}
        </p>

        <p className="text-[12.5px] text-[#6E6355]">
          ※ 원음 우선 원칙에 따라 가짜 샘플 녹음은 생성하지 않습니다.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="btn-3d-bamboo min-h-[48px] rounded-full bg-[#2F8F6B] border-2 border-[#1E664B] text-white font-bold text-[15px] cursor-pointer"
        >
          확인했어요
        </button>
      </div>
    </div>
  );
}
