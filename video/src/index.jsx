import { Composition, registerRoot } from 'remotion'
import { Film, TOTAL } from './Film.jsx'

const Root = () => <Composition id="Film" component={Film} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />
registerRoot(Root)
