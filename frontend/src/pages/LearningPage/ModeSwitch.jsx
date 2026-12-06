import { useSearchParams } from 'react-router-dom';

export default function ModeSwitch({ owner, learner }) {
  const [params] = useSearchParams();
  return params.get('mode') === 'owner' ? owner : learner;
}
