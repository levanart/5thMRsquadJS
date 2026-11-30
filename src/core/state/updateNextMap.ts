import { TMap } from 'squad-rcon';
import { EVENTS } from '../../constants';
import { getServersState } from '../../serversState';
import { requestState } from './request-state';

export const updateNextMap = async (id: number) => {
  const state = getServersState(id);
  const { logger } = state;

  logger.log('Updating next map');

  return requestState<TMap>(state, EVENTS.SHOW_NEXT_MAP, (data) => {
    state.nextMap = data;
    logger.log('Updated next map');
  });
};
