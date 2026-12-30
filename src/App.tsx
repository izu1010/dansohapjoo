import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  loadSavedSettings,
  loadSkipEarphoneTip,
  saveSettings,
  saveSkipEarphoneTip,
  type AppSettings,
  type PlaybackSpeed,
  type RangeMode,
} from './data/arirang';
import {
  SONGS,
  beatToTime,
  buildSongTimedBreathMarks,
  buildSongTimedNotes,
  buildSongTimedRestMarks,
  getSongById,
  getSongSectionBounds,
  getTotalJeonggans,
  loadSongSync,
  resetSongSync,
  saveSongSync,
  type SongData,
  type SongId,
  type SongSyncConfig,
} from './data/songs';
import { useDualAudioEngine, type AudioLoopConfig } from './hooks/useDualAudioEngine';
import { useIsCompactPhone } from './hooks/useIsCompactPhone';
import { useRecorder } from './hooks/useRecorder';
import { useWakeLock } from './hooks/useWakeLock';
import { HomeView } from './components/HomeView';
import { HowToPlayModal } from './components/HowToPlayModal';
import { EarphoneTipModal, MicErrorModal } from './components/RecordingModals';
import { ReplayModal } from './components/ReplayModal';
import { RotateToLandscapeOverlay } from './components/RotateToLandscapeOverlay';
import { SettingsDrawer } from './components/SettingsDrawer';
import { SongSelectorModal } from './components/SongSelectorModal';
import { StudioView } from './components/StudioView';

type ActiveView = 'home' | 'studio';

function createDefaultLoop(song: SongData, sync: SongSyncConfig): AudioLoopConfig {
  const totalBeats = getTotalJeonggans(sync);
  const startSec = beatToTime(0, sync);
  const presetBeats = Math.min(totalBeats, sync.beatsPerJangdan * 4);
  const endSec = Math.min(song.totalDuration, beatToTime(presetBeats, sync));
  return {
    enabled: false,
    startSec,
    endSec: Math.max(startSec + Math.max(0.5, sync.beatDur), endSec),
  };
}

export default function App() {
  const [view, setView] = useState<ActiveView>('home');
  const [currentSongId, setCurrentSongId] = useState<SongId>('arirang');
  const currentSong = useMemo(() => getSongById(currentSongId), [currentSongId]);

  const [settings, setSettings] = useState<AppSettings>(() => loadSavedSettings());
  const [songSync, setSongSync] = useState<SongSyncConfig>(() =>
    loadSongSync(getSongById('arirang')),
  );

  const [dansoOn, setDansoOn] = useState(true);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1.0);
  const [rangeMode, setRangeMode] = useState<RangeMode>(() =>
    getSongById('arirang').defaultViewMode === 5 ? 'basic5' : 'all10',
  );
  const [showFingeringCard, setShowFingeringCard] = useState(true);
  const [sectionId, setSectionId] = useState<string>(getSongById('arirang').sections[0].id);
  const [loopConfig, setLoopConfig] = useState<AudioLoopConfig>(() => {
    const initialSong = getSongById('arirang');
    return createDefaultLoop(initialSong, loadSongSync(initialSong));
  });
  const [loopPresetMeasures, setLoopPresetMeasures] = useState<1 | 2 | 4 | null>(null);

  const { isCompactPhone, isPortrait } = useIsCompactPhone();
  const [portraitNotice, setPortraitNotice] = useState<'none' | 'paused' | 'recording_stopped'>(
    'none',
  );
  const [portraitToast, setPortraitToast] = useState<string | null>(null);

  const [songSelectorOpen, setSongSelectorOpen] = useState(false);
  const [howToOpen, setHowToOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [earphoneOpen, setEarphoneOpen] = useState(false);
  const [replayOpen, setReplayOpen] = useState(false);
  const [selectedTakeId, setSelectedTakeId] = useState<string | null>(null);

  // 스마트폰에서는 항상 5음 모드로 고정 (태블릿/PC는 기존 설정 유지)
  const effectiveRangeMode: RangeMode = isCompactPhone ? 'basic5' : rangeMode;

  const notes = useMemo(
    () => buildSongTimedNotes(currentSong, songSync),
    [currentSong, songSync],
  );
  const restMarks = useMemo(
    () => buildSongTimedRestMarks(currentSong, songSync),
    [currentSong, songSync],
  );
  const breathMarks = useMemo(
    () => buildSongTimedBreathMarks(currentSong, songSync),
    [currentSong, songSync],
  );

  const recorder = useRecorder();

  const songTakes = useMemo(
    () => recorder.takes.filter((t) => t.songId === currentSong.id),
    [recorder.takes, currentSong.id],
  );

  const handleUpdateSettings = useCallback((next: AppSettings) => {
    setSettings(next);
    saveSettings(next);
  }, []);

  const handleUpdateSongSync = useCallback(
    (next: SongSyncConfig) => {
      setSongSync(next);
      saveSongSync(currentSong.id, next);
    },
    [currentSong.id],
  );

  const handleResetSongSync = useCallback(() => {
    const restored = resetSongSync(currentSong);
    setSongSync(restored);
  }, [currentSong]);

  const initialBounds = useMemo(
    () => getSongSectionBounds(currentSong, sectionId, songSync, currentSong.totalDuration),
    [currentSong, sectionId, songSync],
  );

  const finishRecordingAndOpenReplay = useCallback(async () => {
    const take = await recorder.stopRecording();
    if (take) {
      setSelectedTakeId(take.id);
      setReplayOpen(true);
    }
  }, [recorder]);

  const audio = useDualAudioEngine({
    songId: currentSong.id,
    defaultFullUrl: currentSong.audio.fullUrl,
    defaultMrUrl: currentSong.audio.mrUrl,
    defaultDuration: currentSong.totalDuration,
    dansoOn,
    speed,
    masterVolume: settings.masterVolume,
    guideMix: settings.guideMix,
    mrGain: songSync.mrGain ?? 1.0,
    sectionBounds: initialBounds,
    isAllSection: initialBounds.isAll,
    loopConfig,
    onEnded: () => {
      if (recorder.isRecording) {
        void finishRecordingAndOpenReplay();
      }
    },
  });

  const sectionBounds = useMemo(
    () => getSongSectionBounds(currentSong, sectionId, songSync, audio.duration),
    [currentSong, sectionId, songSync, audio.duration],
  );

  // 재생 중 모바일 화면 자동 꺼짐 방지 (지원 브라우저 한정)
  useWakeLock(audio.isPlaying);

  // 스마트폰에서 연주/녹음 도중 세로 모드로 회전하면 안전하게 일시정지 및 녹음 중단 안내
  useEffect(() => {
    if (isCompactPhone && isPortrait) {
      if (recorder.isRecording) {
        audio.pause();
        void recorder.stopRecording();
        setPortraitNotice('recording_stopped');
        setPortraitToast('세로 화면 전환으로 녹음이 안전하게 중단되었어요.');
      } else if (audio.isPlaying) {
        audio.pause();
        setPortraitNotice('paused');
      }
    } else if (!isPortrait && portraitNotice !== 'none') {
      setPortraitNotice('none');
    }
  }, [audio, isCompactPhone, isPortrait, portraitNotice, recorder]);

  useEffect(() => {
    if (!portraitToast || isPortrait) return;
    const timer = window.setTimeout(() => setPortraitToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [portraitToast, isPortrait]);

  // 곡 전환 시 재생·녹음·루프·위치·구간·뷰 모드 안전하게 초기화
  const handleSelectSong = useCallback(
    (nextSong: SongData) => {
      setSongSelectorOpen(false);
      if (nextSong.id === currentSong.id) return;

      if (recorder.isRecording) {
        void recorder.stopRecording();
      }
      audio.stop(0);
      setReplayOpen(false);
      setSelectedTakeId(null);

      const nextSync = loadSongSync(nextSong);
      setCurrentSongId(nextSong.id);
      setSongSync(nextSync);
      setSectionId(nextSong.sections[0]?.id ?? 'all');
      setRangeMode(nextSong.defaultViewMode === 5 ? 'basic5' : 'all10');
      setLoopConfig(createDefaultLoop(nextSong, nextSync));
      setLoopPresetMeasures(null);
    },
    [audio, currentSong.id, recorder],
  );

  const handleChangeSection = useCallback(
    (nextSectionId: string) => {
      setSectionId(nextSectionId);
      const bounds = getSongSectionBounds(currentSong, nextSectionId, songSync, audio.duration);
      const safeEnd = Math.min(audio.duration, bounds.end);
      setLoopConfig((prev) => ({
        ...prev,
        startSec: bounds.start,
        endSec: Math.max(bounds.start + Math.max(0.5, songSync.beatDur), safeEnd),
      }));
      setLoopPresetMeasures(null);
      audio.seek(bounds.start);
    },
    [audio, currentSong, songSync],
  );

  const minLoopSpan = Math.max(0.5, songSync.beatDur);

  const handleToggleLoop = useCallback(() => {
    setLoopConfig((prev) => {
      const nextEnabled = !prev.enabled;
      if (nextEnabled) {
        const cur = audio.getCurrentTimeRef();
        if (cur < prev.startSec - 0.05 || cur >= prev.endSec - 0.05) {
          audio.seek(prev.startSec);
        }
      }
      return { ...prev, enabled: nextEnabled };
    });
  }, [audio]);

  const handleSetLoopA = useCallback(() => {
    const cur = Math.max(0, Math.min(audio.duration - minLoopSpan, audio.getCurrentTimeRef()));
    const measureLen = songSync.beatsPerJangdan * songSync.beatDur;
    setLoopConfig((prev) => {
      const nextEnd =
        prev.endSec >= cur + minLoopSpan
          ? prev.endSec
          : Math.min(audio.duration, cur + Math.max(minLoopSpan, measureLen));
      return {
        ...prev,
        enabled: true,
        startSec: Number(cur.toFixed(3)),
        endSec: Number(nextEnd.toFixed(3)),
      };
    });
    setLoopPresetMeasures(null);
  }, [audio, minLoopSpan, songSync.beatDur, songSync.beatsPerJangdan]);

  const handleSetLoopB = useCallback(() => {
    const cur = Math.max(minLoopSpan, Math.min(audio.duration, audio.getCurrentTimeRef()));
    const measureLen = songSync.beatsPerJangdan * songSync.beatDur;
    setLoopConfig((prev) => {
      const nextStart =
        prev.startSec <= cur - minLoopSpan
          ? prev.startSec
          : Math.max(0, cur - Math.max(minLoopSpan, measureLen));
      return {
        ...prev,
        enabled: true,
        startSec: Number(nextStart.toFixed(3)),
        endSec: Number(cur.toFixed(3)),
      };
    });
    setLoopPresetMeasures(null);
  }, [audio, minLoopSpan, songSync.beatDur, songSync.beatsPerJangdan]);

  const handleApplyLoopPreset = useCallback(
    (measures: 1 | 2 | 4) => {
      const totalJeonggans = getTotalJeonggans(songSync);
      const bpj = Math.max(1, songSync.beatsPerJangdan);
      const cur = audio.getCurrentTimeRef();

      let curBeat = 0;
      for (let b = 0; b < totalJeonggans; b++) {
        if (cur >= beatToTime(b, songSync)) {
          curBeat = b;
        } else {
          break;
        }
      }
      const maxStartMeasure = Math.max(0, songSync.totalJangdans - measures);
      const startMeasure = Math.min(maxStartMeasure, Math.floor(curBeat / bpj));
      const startBeat = startMeasure * bpj;
      const endBeat = Math.min(totalJeonggans, (startMeasure + measures) * bpj);

      const startSec = Number(beatToTime(startBeat, songSync).toFixed(3));
      const endSec = Number(
        Math.min(audio.duration, Math.max(startSec + minLoopSpan, beatToTime(endBeat, songSync))).toFixed(3),
      );

      setLoopConfig({ enabled: true, startSec, endSec });
      setLoopPresetMeasures(measures);
      if (cur < startSec - 0.05 || cur >= endSec - 0.05) {
        audio.seek(startSec);
      }
    },
    [audio, minLoopSpan, songSync],
  );

  const handleDragLoopBounds = useCallback(
    (edge: 'A' | 'B', rawSec: number) => {
      const clamped = Math.max(0, Math.min(audio.duration, rawSec));
      setLoopConfig((prev) => {
        if (edge === 'A') {
          const nextA = Math.min(clamped, prev.endSec - minLoopSpan);
          return { ...prev, startSec: Number(Math.max(0, nextA).toFixed(3)) };
        }
        const nextB = Math.max(clamped, prev.startSec + minLoopSpan);
        return { ...prev, endSec: Number(Math.min(audio.duration, nextB).toFixed(3)) };
      });
      setLoopPresetMeasures(null);
    },
    [audio.duration, minLoopSpan],
  );

  const handleApplyLoopRange = useCallback(
    (rawStartSec: number, rawEndSec: number) => {
      const startSec = Number(Math.max(0, Math.min(audio.duration - minLoopSpan, rawStartSec)).toFixed(3));
      const endSec = Number(
        Math.min(audio.duration, Math.max(startSec + minLoopSpan, rawEndSec)).toFixed(3),
      );
      setLoopConfig({ enabled: true, startSec, endSec });
      setLoopPresetMeasures(null);
      audio.seek(startSec);
    },
    [audio, minLoopSpan],
  );

  const handleStartEnsemble = useCallback(() => {
    setDansoOn(true);
    setSpeed(1.0);
    setRangeMode(currentSong.defaultViewMode === 5 ? 'basic5' : 'all10');
    setShowFingeringCard(true);
    setSectionId(currentSong.sections[0]?.id ?? 'all');
    setLoopConfig(createDefaultLoop(currentSong, songSync));
    setLoopPresetMeasures(null);
    audio.stop(0);
    setView('studio');
  }, [audio, currentSong, songSync]);

  const handleStartSolo = useCallback(() => {
    setDansoOn(true);
    setSpeed(0.85);
    setRangeMode('basic5');
    setShowFingeringCard(true);
    setSectionId(currentSong.sections[0]?.id ?? 'all');
    setLoopConfig(createDefaultLoop(currentSong, songSync));
    setLoopPresetMeasures(null);
    audio.stop(0);
    setView('studio');
  }, [audio, currentSong, songSync]);

  const handleGoHome = useCallback(() => {
    if (recorder.isRecording) {
      void recorder.stopRecording();
    }
    audio.pause();
    setView('home');
  }, [audio, recorder]);

  const handlePlayPause = useCallback(() => {
    if (audio.isPlaying) {
      audio.pause();
    } else {
      void audio.play();
    }
  }, [audio]);

  const handleStop = useCallback(() => {
    if (recorder.isRecording) {
      void finishRecordingAndOpenReplay();
    }
    const targetStart = settings.skipIntroAfterStop
      ? songSync.mainStart
      : sectionBounds.start;
    audio.stop(targetStart);
  }, [
    audio,
    finishRecordingAndOpenReplay,
    recorder.isRecording,
    sectionBounds.start,
    settings.skipIntroAfterStop,
    songSync.mainStart,
  ]);

  const handleRestart = useCallback(() => {
    const startPos = loopConfig.enabled ? loopConfig.startSec : sectionBounds.start;
    if (audio.isPlaying) {
      void audio.play(startPos);
    } else {
      audio.seek(startPos);
    }
  }, [audio, loopConfig.enabled, loopConfig.startSec, sectionBounds.start]);

  const beginRecordingFlow = useCallback(
    async (autoTurnOffDanso: boolean) => {
      const dansoOnAtStart = autoTurnOffDanso ? false : dansoOn;
      if (autoTurnOffDanso) {
        setDansoOn(false);
      }
      const isLoopRec = loopConfig.enabled && loopConfig.endSec - loopConfig.startSec >= 0.35;
      const startAt = isLoopRec
        ? loopConfig.startSec
        : audio.currentTime >= sectionBounds.end - 0.5 ||
            audio.currentTime < sectionBounds.start
          ? sectionBounds.start
          : audio.currentTime;
      const started = await recorder.startRecording(
        currentSong.id,
        currentSong.title,
        startAt,
        speed,
        isLoopRec ? { startSec: loopConfig.startSec, endSec: loopConfig.endSec } : null,
        dansoOnAtStart,
        effectiveRangeMode,
      );
      if (started) {
        await audio.play(startAt);
      }
    },
    [
      audio,
      currentSong.id,
      currentSong.title,
      dansoOn,
      effectiveRangeMode,
      loopConfig.enabled,
      loopConfig.endSec,
      loopConfig.startSec,
      recorder,
      sectionBounds.end,
      sectionBounds.start,
      speed,
    ],
  );

  const handleToggleRecord = useCallback(() => {
    if (recorder.isRecording) {
      audio.pause();
      void finishRecordingAndOpenReplay();
      return;
    }
    if (loadSkipEarphoneTip()) {
      void beginRecordingFlow(true);
    } else {
      setEarphoneOpen(true);
    }
  }, [audio, beginRecordingFlow, finishRecordingAndOpenReplay, recorder.isRecording]);

  const handleConfirmEarphone = useCallback(
    (autoTurnOffDanso: boolean, skipNextTime: boolean) => {
      setEarphoneOpen(false);
      if (skipNextTime) {
        saveSkipEarphoneTip(true);
      }
      void beginRecordingFlow(autoTurnOffDanso);
    },
    [beginRecordingFlow],
  );

  // Spacebar shortcut for Play/Pause inside StudioView
  useEffect(() => {
    if (view !== 'studio') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (songSelectorOpen || howToOpen || settingsOpen || earphoneOpen || replayOpen) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'BUTTON' || tag === 'TEXTAREA') return;
      if (e.code === 'Space') {
        e.preventDefault();
        handlePlayPause();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    earphoneOpen,
    handlePlayPause,
    howToOpen,
    replayOpen,
    settingsOpen,
    songSelectorOpen,
    view,
  ]);

  return (
    <>
      {view === 'home' ? (
        <HomeView
          currentSong={currentSong}
          songs={SONGS}
          isCompactPhone={isCompactPhone}
          onSelectSong={handleSelectSong}
          onStartEnsemble={handleStartEnsemble}
          onStartSolo={handleStartSolo}
          onOpenSongSelector={() => setSongSelectorOpen(true)}
          onOpenHowTo={() => setHowToOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      ) : (
        <StudioView
          song={currentSong}
          sync={songSync}
          isCompactPhone={isCompactPhone}
          dansoOn={dansoOn}
          onToggleDanso={() =>
            setDansoOn((v) => {
              const next = !v;
              if (next && recorder.isRecording) {
                recorder.markDansoOnDuringRecording();
              }
              return next;
            })
          }
          speed={speed}
          onChangeSpeed={setSpeed}
          rangeMode={effectiveRangeMode}
          onToggleRange={() => {
            if (isCompactPhone) return;
            setRangeMode((v) => (v === 'all10' ? 'basic5' : 'all10'));
          }}
          showFingeringCard={showFingeringCard}
          onToggleFingeringCard={() => setShowFingeringCard((v) => !v)}
          sectionId={sectionId}
          onChangeSection={handleChangeSection}
          settings={settings}
          notes={notes}
          restMarks={restMarks}
          breathMarks={breathMarks}
          currentTime={audio.currentTime}
          duration={audio.duration}
          isPlaying={audio.isPlaying}
          isRecording={recorder.isRecording}
          micLevel={recorder.micLevel}
          recordElapsedSec={recorder.elapsedSec}
          takeCount={songTakes.length}
          loopConfig={loopConfig}
          loopPresetMeasures={loopPresetMeasures}
          loopIteration={audio.loopIteration}
          onToggleLoop={handleToggleLoop}
          onSetLoopA={handleSetLoopA}
          onSetLoopB={handleSetLoopB}
          onApplyLoopPreset={handleApplyLoopPreset}
          onApplyLoopRange={handleApplyLoopRange}
          onDragLoopBounds={handleDragLoopBounds}
          onGoHome={handleGoHome}
          onOpenSongSelector={() => setSongSelectorOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onPlayPause={handlePlayPause}
          onStop={handleStop}
          onRestart={handleRestart}
          onSeek={audio.seek}
          onToggleRecord={handleToggleRecord}
          onOpenReplay={() => {
            if (songTakes.length > 0) {
              setSelectedTakeId(songTakes[0].id);
              setReplayOpen(true);
            }
          }}
        />
      )}

      <SongSelectorModal
        open={songSelectorOpen}
        songs={SONGS}
        currentSongId={currentSong.id}
        isCompactPhone={isCompactPhone}
        onSelectSong={handleSelectSong}
        onClose={() => setSongSelectorOpen(false)}
      />

      <HowToPlayModal
        open={howToOpen}
        isCompactPhone={isCompactPhone}
        onClose={() => setHowToOpen(false)}
      />

      <SettingsDrawer
        open={settingsOpen}
        isCompactPhone={isCompactPhone}
        onClose={() => setSettingsOpen(false)}
        song={currentSong}
        sync={songSync}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onUpdateSync={handleUpdateSongSync}
        onResetSync={handleResetSongSync}
        sources={audio.sources}
        fullState={audio.fullState}
        mrState={audio.mrState}
        fullDuration={audio.fullDuration}
        mrDuration={audio.mrDuration}
        currentTime={audio.currentTime}
        isPlaying={audio.isPlaying}
        onSelectLocalFile={audio.setLocalFile}
        onRestoreDefaultPath={audio.restoreDefaultPath}
      />

      <EarphoneTipModal
        open={earphoneOpen}
        defaultAutoOff={true}
        isCompactPhone={isCompactPhone}
        onCancel={() => setEarphoneOpen(false)}
        onConfirm={handleConfirmEarphone}
      />

      <MicErrorModal error={recorder.micError} onClose={recorder.clearMicError} />

      <ReplayModal
        open={replayOpen}
        isCompactPhone={isCompactPhone}
        onClose={() => setReplayOpen(false)}
        songTitle={currentSong.title}
        jangdanName={currentSong.jangdanName}
        sync={songSync}
        notes={notes}
        takes={songTakes}
        selectedTakeId={selectedTakeId}
        onSelectTake={setSelectedTakeId}
        mrUrl={audio.getMrUrl()}
        isMrReady={audio.isMrReady()}
        showSyncScore={settings.showSyncScore}
        scoreDifficulty={settings.scoreDifficulty}
        showRegisterBadge={settings.showRegisterBadge}
        onRecordAgain={handleToggleRecord}
        onDeleteTake={recorder.deleteTake}
      />

      {/* 세로→가로 복귀 시 녹음 중단 안내 토스트 */}
      {portraitToast && !isPortrait && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[90] rounded-full bg-[#2E2A25] text-[#FFFDF8] border-2 border-[#E05D5D] px-4 py-2 text-[12px] font-bold shadow-lg whitespace-nowrap"
        >
          {portraitToast}
        </div>
      )}

      {/* 일반 스마트폰 세로 모드 차단 안내 오버레이 */}
      <RotateToLandscapeOverlay visible={isCompactPhone && isPortrait} notice={portraitNotice} />
    </>
  );
}
