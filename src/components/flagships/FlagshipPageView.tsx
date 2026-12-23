import FlagshipLadder from './FlagshipLadder';
import Appeal2262Workbench from './Appeal2262Workbench';
import ClosedIslands1254Workbench from './ClosedIslands1254Workbench';
import StoneGame1140Workbench from './StoneGame1140Workbench';
import type { FlagshipMeta } from '../../data/flagships';
import type { HighlightedLanguageFile } from '../debugger/types';

interface FlagshipPageViewProps {
  meta: FlagshipMeta;
  files: HighlightedLanguageFile[];
}

export default function FlagshipPageView({ meta, files }: FlagshipPageViewProps) {
  return (
    <FlagshipLadder meta={meta}>
      {meta.id === 2262 && <Appeal2262Workbench files={files} />}
      {meta.id === 1254 && <ClosedIslands1254Workbench files={files} />}
      {meta.id === 1140 && <StoneGame1140Workbench files={files} />}
    </FlagshipLadder>
  );
}
