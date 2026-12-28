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
  buildSongTimedNotes,
  buildSongTimedRestMarks,
  getSongById,
  getSongSectionBounds,
  loadSongSync,
  resetSongSync,
  saveSongSync,
  type SongData,
  type SongId,
  type SongSyncConfig,
} from './data/songs';
import { useDualAudioEngine } from './hooks/useDualAudioEngine';
import { useRecorder } from './hooks/useRecorder';
import { HomeView } from './components/HomeView';
import { HowToPlayModal } from './components/HowToPlayModal';
import { EarphoneTipModal, MicErrorModal } from './components/RecordingModals';
import { ReplayModal } from './components/ReplayModal';
import { SettingsDrawer } from './components/SettingsDrawer';
import { SongSelectorModal } from './components/SongSelectorModal';
import { StudioView } from './components/StudioView';

type ActiveView = 'home' | 'studio';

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

  const [songSelectorOpen, setSongSelectorOpen] = useState(false);
  const [howToOpen, setHowToOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [earphoneOpen, setEarphoneOpen] = useState(false);
  const [replayOpen, setReplayOpen] = useState(false);
  const [selectedTakeId, setSelectedTakeId] = useState<string | null>(null);

  const notes = useMemo(
    () => buildSongTimedNotes(currentSong, songSync),
    [currentSong, songSync],
  );
  const restMarks = useMemo(
    () => buildSongTimedRestMarks(currentSong, songSync),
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
    sectionBounds: initialBounds,
    isAllSection: initialBounds.isAll,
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

  // 곡 전환 시 재생·녹음·탭 보정·위치·파티클·구간·뷰 모드 안전하게 초기화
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

      setCurrentSongId(nextSong.id);
      setSongSync(loadSongSync(nextSong));
      setSectionId(nextSong.sections[0]?.id ?? 'all');
      setRangeMode(nextSong.defaultViewMode === 5 ? 'basic5' : 'all10');
    },
    [audio, currentSong.id, recorder],
  );

  const handleChangeSection = useCallback(
    (nextSectionId: string) => {
      setSectionId(nextSectionId);
      const bounds = getSongSectionBounds(currentSong, nextSectionId, songSync, audio.duration);
      audio.seek(bounds.start);
    },
    [audio, currentSong, songSync],
  );

  const handleStartEnsemble = useCallback(() => {
    setDansoOn(true);
    setSpeed(1.0);
    setRangeMode(currentSong.defaultViewMode === 5 ? 'basic5' : 'all10');
    setShowFingeringCard(true);
    setSectionId(currentSong.sections[0]?.id ?? 'all');
    audio.stop(0);
    setView('studio');
  }, [audio, currentSong]);

  const handleStartSolo = useCallback(() => {
    setDansoOn(true);
    setSpeed(0.85);
    setRangeMode('basic5');
    setShowFingeringCard(true);
    setSectionId(currentSong.sections[0]?.id ?? 'all');
    audio.stop(0);
    setView('studio');
  }, [audio, currentSong]);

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
    const startPos = sectionBounds.start;
    if (audio.isPlaying) {
      void audio.play(startPos);
    } else {
      audio.seek(startPos);
    }
  }, [audio, sectionBounds.start]);

  const beginRecordingFlow = useCallback(
    async (autoTurnOffDanso: boolean) => {
      if (autoTurnOffDanso) {
        setDansoOn(false);
      }
      const startAt =
        audio.currentTime >= sectionBounds.end - 0.5 ||
        audio.currentTime < sectionBounds.start
          ? sectionBounds.start
          : audio.currentTime;
      const started = await recorder.startRecording(
        currentSong.id,
        currentSong.title,
        startAt,
        speed,
      );
      if (started) {
        await audio.play(startAt);
      }
    },
    [audio, currentSong.id, currentSong.title, recorder, sectionBounds.end, sectionBounds.start, speed],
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
          isMissingAudio={audio.isMissingAudio}
          hasFullAudio={audio.fullState === 'ready'}
          hasMrAudio={audio.mrState === 'ready'}
          onStartEnsemble={handleStartEnsemble}
          onStartSolo={handleStartSolo}
          onOpenSongSelector={() => setSongSelectorOpen(true)}
          onOpenHowTo={() => setHowToOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onSelectLocalFile={audio.setLocalFile}
        />
      ) : (
        <StudioView
          song={currentSong}
          sync={songSync}
          dansoOn={dansoOn}
          onToggleDanso={() => setDansoOn((v) => !v)}
          speed={speed}
          onChangeSpeed={setSpeed}
          rangeMode={rangeMode}
          onToggleRange={() => setRangeMode((v) => (v === 'all10' ? 'basic5' : 'all10'))}
          showFingeringCard={showFingeringCard}
          onToggleFingeringCard={() => setShowFingeringCard((v) => !v)}
          sectionId={sectionId}
          onChangeSection={handleChangeSection}
          settings={settings}
          notes={notes}
          restMarks={restMarks}
          currentTime={audio.currentTime}
          duration={audio.duration}
          isPlaying={audio.isPlaying}
          isMissingAudio={audio.isMissingAudio}
          hasFullAudio={audio.fullState === 'ready'}
          hasMrAudio={audio.mrState === 'ready'}
          isRecording={recorder.isRecording}
          micLevel={recorder.micLevel}
          recordElapsedSec={recorder.elapsedSec}
          takeCount={songTakes.length}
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
          onSelectLocalFile={audio.setLocalFile}
        />
      )}

      <SongSelectorModal
        open={songSelectorOpen}
        songs={SONGS}
        currentSongId={currentSong.id}
        onSelectSong={handleSelectSong}
        onClose={() => setSongSelectorOpen(false)}
      />

      <HowToPlayModal open={howToOpen} onClose={() => setHowToOpen(false)} />

      <SettingsDrawer
        open={settingsOpen}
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
        currentTime={audio.currentTime}
        isPlaying={audio.isPlaying}
        onSelectLocalFile={audio.setLocalFile}
        onRestoreDefaultPath={audio.restoreDefaultPath}
      />

      <EarphoneTipModal
        open={earphoneOpen}
        defaultAutoOff={true}
        onCancel={() => setEarphoneOpen(false)}
        onConfirm={handleConfirmEarphone}
      />

      <MicErrorModal error={recorder.micError} onClose={recorder.clearMicError} />

      <ReplayModal
        open={replayOpen}
        onClose={() => setReplayOpen(false)}
        songTitle={currentSong.title}
        takes={songTakes}
        selectedTakeId={selectedTakeId}
        onSelectTake={setSelectedTakeId}
        mrUrl={audio.getMrUrl()}
        isMrReady={audio.isMrReady()}
        onRecordAgain={handleToggleRecord}
        onDeleteTake={recorder.deleteTake}
      />
    </>
  );
}
