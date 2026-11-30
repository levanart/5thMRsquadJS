import { TMap } from 'squad-rcon';
import { EVENTS } from '../../constants';
import { getServersState } from '../../serversState';
import { requestState } from './request-state';

export const updateCurrentMap = async (id: number) => {
  const state = getServersState(id);
  const { logger } = state;

  logger.log('Updating current map');

  return requestState<TMap>(state, EVENTS.SHOW_CURRENT_MAP, (data) => {
    state.currentMap = data;
    logger.log('Updated current map');
  });
};
