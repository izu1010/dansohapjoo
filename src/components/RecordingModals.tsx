import { useState } from 'react';
import type { MicErrorInfo } from '../hooks/useRecorder';
import { AlertIcon, CloseIcon, HeadphonesIcon, MicIcon } from './Icons';

interface EarphoneTipModalProps {
  open: boolean;
  defaultAutoOff: boolean;
  onCancel: () => void;
  onConfirm: (autoTurnOffDanso: boolean, skipNextTime: boolean) => void;
  isCompactPhone?: boolean;
}

export function EarphoneTipModal({
  open,
  defaultAutoOff,
  onCancel,
  onConfirm,
  isCompactPhone = false,
}: EarphoneTipModalProps) {
  const [autoOff, setAutoOff] = useState(defaultAutoOff);
  const [skipNext, setSkipNext] = useState(false);

  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 z-50 bg-[#2E2A25]/45 flex items-center justify-center ${
        isCompactPhone ? 'p-2 safe-area-overlay' : 'p-4'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="earphone-modal-title"
    >
      <div
        className={`card-hanji w-full max-w-[490px] max-h-[92dvh] overflow-y-auto hanji-scroll flex flex-col ${
          isCompactPhone ? 'rounded-[20px] p-4 gap-2.5' : 'rounded-[26px] p-6 gap-4'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className={`rounded-2xl bg-[#E4F3EC] border-2 border-[#2F8F6B] text-[#1E664B] inline-flex items-center justify-center shrink-0 ${
                isCompactPhone ? 'w-9 h-9' : 'w-12 h-12'
              }`}
            >
              <HeadphonesIcon className={isCompactPhone ? 'w-5 h-5' : 'w-6 h-6'} />
            </span>
            <div>
              <h2
                id="earphone-modal-title"
                className={`font-display text-[#2E2A25] ${
                  isCompactPhone ? 'text-[18px]' : 'text-[22px]'
                }`}
              >
                이어폰 착용 안내
              </h2>
              <p className="text-[12px] font-bold text-[#6E6355]">녹음 전 잠시만 확인해 주세요</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="닫기"
            className={`rounded-full bg-[#FAF5EA] border border-[#E3D7C3] inline-flex items-center justify-center cursor-pointer shrink-0 ${
              isCompactPhone ? 'w-8 h-8' : 'w-10 h-10'
            }`}
          >
            <CloseIcon className={isCompactPhone ? 'w-4 h-4' : 'w-5 h-5'} />
          </button>
        </div>

        <p
          className={`rounded-2xl bg-[#FAF5EA] border border-[#E3D7C3] leading-relaxed text-[#2E2A25] ${
            isCompactPhone ? 'p-3 text-[12.5px]' : 'p-4 text-[14.5px]'
          }`}
        >
          이어폰을 끼고 녹음하면 스피커 반주가 섞이지 않고 <strong>내 단소 소리만</strong> 깔끔하게
          담겨요. 녹음 파일은 서버로 보내지 않고 이 기기 브라우저 안에만 잠깐 저장됩니다.
        </p>

        <div className={`flex flex-col ${isCompactPhone ? 'gap-1' : 'gap-2'}`}>
          <label
            className={`flex items-center gap-2.5 font-bold text-[#2E2A25] cursor-pointer ${
              isCompactPhone ? 'text-[12.5px] min-h-[28px]' : 'text-[14px] min-h-[36px]'
            }`}
          >
            <input
              type="checkbox"
              checked={autoOff}
              onChange={(e) => setAutoOff(e.target.checked)}
              className="w-4.5 h-4.5 accent-[#2F8F6B]"
            />
            <span>녹음 시작 시 단소 OFF(내 차례!)로 자동 전환</span>
          </label>
          <label
            className={`flex items-center gap-2.5 font-bold text-[#6E6355] cursor-pointer ${
              isCompactPhone ? 'text-[12.5px] min-h-[28px]' : 'text-[14px] min-h-[36px]'
            }`}
          >
            <input
              type="checkbox"
              checked={skipNext}
              onChange={(e) => setSkipNext(e.target.checked)}
              className="w-4.5 h-4.5 accent-[#2F8F6B]"
            />
            <span>다음부터 이 안내 보지 않기</span>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className={`btn-3d-surface rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] font-bold text-[#5D5244] cursor-pointer ${
              isCompactPhone ? 'h-[38px] text-[13px]' : 'min-h-[48px] text-[15px]'
            }`}
          >
            취소
          </button>
          <button
            type="button"
            onClick={() => onConfirm(autoOff, skipNext)}
            className={`btn-3d-coral rounded-full bg-[#E05D5D] border-2 border-[#A83232] font-bold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              isCompactPhone ? 'h-[38px] text-[13px]' : 'min-h-[48px] text-[15px]'
            }`}
          >
            <MicIcon className="w-4 h-4" />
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
      className="fixed inset-0 z-50 bg-[#2E2A25]/45 flex items-center justify-center p-3 safe-area-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mic-err-title"
    >
      <div className="card-hanji w-full max-w-[460px] max-h-[92dvh] overflow-y-auto hanji-scroll rounded-[22px] p-5 flex flex-col gap-3.5">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-2xl bg-[#FCEAEA] border-2 border-[#E05D5D] text-[#A83232] inline-flex items-center justify-center shrink-0">
            <AlertIcon className="w-5.5 h-5.5" />
          </span>
          <h2 id="mic-err-title" className="font-display text-[20px] text-[#2E2A25]">
            {error.title}
          </h2>
        </div>

        <p className="rounded-2xl bg-[#FAF5EA] border border-[#E3D7C3] p-3.5 text-[14px] leading-relaxed text-[#2E2A25]">
          {error.message}
        </p>

        <p className="text-[12px] text-[#6E6355]">
          ※ 원음 우선 원칙에 따라 가짜 샘플 녹음은 생성하지 않습니다.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="btn-3d-bamboo min-h-[42px] rounded-full bg-[#2F8F6B] border-2 border-[#1E664B] text-white font-bold text-[14px] cursor-pointer"
        >
          확인했어요
        </button>
      </div>
    </div>
  );
}
