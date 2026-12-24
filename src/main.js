import { buildTournamentLadder, getStageById, resolveDifficultyConfig } from './data/levels.js';
import { SoundManager } from './game/audio.js';
import { InputManager } from './game/input.js';
import { GameEngine } from './game/engine.js';
import { OrientationOverlay } from './ui/orientationOverlay.js';
import { HomeScreen } from './ui/homeScreen.js';
import { SelectScreen } from './ui/selectScreen.js';
import { FightHud } from './ui/fightHud.js';
import { ResultScreen } from './ui/resultScreen.js';
import { PetScreen } from './ui/petScreen.js';

const canvas = document.getElementById('game-canvas');
const uiRoot = document.getElementById('ui-root');

const audio = new SoundManager();
const input = new InputManager();

const state = {
  screen: 'home', // 'home' | 'select' | 'fight' | 'result'
  mode: 'tournament', // 'tournament' | 'free'
  difficultyId: 'easy', // 'easy' | 'normal' | 'hard'
  ladder: [],
  levelIndex: 0,
  freeConfig: { p1Id: 'felina', p2Id: 'chiquitin', stageId: 'living_room', difficultyId: 'easy' },
  pausedByUser: false,
  pausedByOrientation: false,
  pausedByTouchEditor: false
};

const engine = new GameEngine(canvas, input, audio, {
  onDialogue: (dlg) => fightHud.setDialogue(dlg),
  onBanner: (text) => fightHud.setBanner(text),
  onHudUpdate: (snap) => fightHud.updateSnapshot(snap),
  onMatchEnd: (result) => {
    state.screen = 'result';
    fightHud.hide();
    resultScreen.show({
      mode: state.mode,
      isFinalLevel: state.mode === 'tournament' && state.levelIndex >= state.ladder.length - 1,
      result
    });
  }
});

const homeScreen = new HomeScreen(uiRoot, audio, {
  onStartMode: (mode) => {
    if (mode === 'pet') {
      state.screen = 'pet';
      homeScreen.hide();
      engine.setPaused(true);
      petScreen.show();
      return;
    }
    state.mode = mode;
    state.screen = 'select';
    homeScreen.hide();
    selectScreen.open(mode);
  }
});

const petScreen = new PetScreen(uiRoot, audio, {
  onBack: () => {
    petScreen.hide();
    goHome();
  }
});

const selectScreen = new SelectScreen(uiRoot, audio, {
  onBack: () => {
    state.screen = 'home';
    selectScreen.hide();
    homeScreen.show();
    engine.startDemo();
  },
  onDifficultyChange: (difficultyId) => {
    state.difficultyId = difficultyId;
  },
  onConfirmTournament: (playerCatId, difficultyId) => {
    state.mode = 'tournament';
    state.difficultyId = difficultyId || state.difficultyId;
    state.ladder = buildTournamentLadder(playerCatId);
    state.levelIndex = 0;
    startCurrentMatch(playerCatId);
  },
  onConfirmFreeFight: (freeConfig) => {
    state.mode = 'free';
    state.difficultyId = freeConfig.difficultyId || state.difficultyId;
    state.freeConfig = freeConfig;
    startCurrentMatch(freeConfig.p1Id);
  }
});

const fightHud = new FightHud(uiRoot, input, audio, {
  onSkipDialogue: () => engine.skipDialogue(),
  onPauseToggle: () => toggleUserPause(),
  onResume: () => setUserPause(false),
  onEditTouchChange: (isEditing) => {
    state.pausedByTouchEditor = isEditing;
    input.setDisabled(isEditing);
    syncEnginePause();
  },
  onRestart: () => {
    setUserPause(false);
    startCurrentMatch(state.mode === 'tournament' ? engine.matchConfig.p1Id : state.freeConfig.p1Id);
  },
  onQuit: () => {
    setUserPause(false);
    goHome();
  }
});

const resultScreen = new ResultScreen(uiRoot, audio, {
  onNextLevel: () => {
    state.levelIndex = Math.min(state.ladder.length - 1, state.levelIndex + 1);
    startCurrentMatch(engine.matchConfig.p1Id);
  },
  onRetry: () => {
    if (state.mode === 'tournament' && state.levelIndex >= state.ladder.length - 1 && engine.p1?.hp > 0) {
      state.levelIndex = 0;
    }
    startCurrentMatch(engine.matchConfig.p1Id);
  },
  onChangeCats: () => {
    resultScreen.hide();
    state.screen = 'select';
    selectScreen.open(state.mode);
  },
  onHome: () => goHome()
});

function syncEnginePause() {
  const shouldPause = state.pausedByUser || state.pausedByOrientation || state.pausedByTouchEditor;
  engine.setPaused(shouldPause);
}

function setUserPause(paused) {
  if (state.screen !== 'fight') return;
  state.pausedByUser = paused;
  fightHud.setPaused(paused);
  syncEnginePause();
}

function toggleUserPause() {
  if (state.screen !== 'fight') return;
  setUserPause(!state.pausedByUser);
}

function startCurrentMatch(playerCatId) {
  homeScreen.hide();
  selectScreen.hide();
  resultScreen.hide();

  state.screen = 'fight';
  state.pausedByUser = false;
  state.pausedByTouchEditor = false;
  input.setDisabled(false);

  if (state.mode === 'tournament') {
    const level = state.ladder[state.levelIndex];
    const diff = resolveDifficultyConfig(state.difficultyId, state.levelIndex, state.ladder.length);
    fightHud.show(level.name, diff);
    engine.startMatch({
      p1Id: playerCatId,
      p2Id: level.opponentId,
      p2Name: level.opponentName,
      p2AltPalette: level.isAltPalette,
      stageId: level.stageId,
      aiProfile: diff.aiProfile,
      p2DamageMultiplier: diff.damageMultiplier,
      difficultyLabel: diff.label,
      bossHpBonus: level.isBoss ? diff.bossHpBonus : 0,
      showDialogue: true
    });
  } else {
    const cfg = state.freeConfig;
    const stage = getStageById(cfg.stageId);
    const diff = resolveDifficultyConfig(state.difficultyId, null);
    fightHud.show(stage.name, diff);
    engine.startMatch({
      p1Id: cfg.p1Id,
      p2Id: cfg.p2Id,
      p2AltPalette: cfg.p1Id === cfg.p2Id,
      stageId: cfg.stageId,
      aiProfile: diff.aiProfile,
      p2DamageMultiplier: diff.damageMultiplier,
      difficultyLabel: diff.label,
      bossHpBonus: 0,
      showDialogue: true
    });
  }

  syncEnginePause();
}

function goHome() {
  state.screen = 'home';
  state.pausedByUser = false;
  state.pausedByTouchEditor = false;
  selectScreen.hide();
  fightHud.hide();
  resultScreen.hide();
  petScreen.hide();
  homeScreen.show();
  engine.startDemo();
}

input.onPauseToggle = () => toggleUserPause();
input.onDialogueSkip = () => {
  if (state.screen === 'fight') engine.skipDialogue();
};

new OrientationOverlay((isPortraitWarning) => {
  state.pausedByOrientation = isPortraitWarning;
  syncEnginePause();
});

// Prevent iOS Safari pinch-zoom gestures on canvas/UI
document.addEventListener('gesturestart', (e) => e.preventDefault());

engine.start();
homeScreen.show();
