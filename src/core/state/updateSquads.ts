import { TSquad } from 'squad-rcon';
import { EVENTS } from '../../constants';
import { getServersState } from '../../serversState';
import { requestState } from './request-state';

export const updateSquads = async (id: number) => {
  const state = getServersState(id);
  const { coreListener, logger } = state;

  logger.log('Updating squads');

  return requestState<TSquad[]>(state, EVENTS.LIST_SQUADS, (data) => {
    state.squads = [...data];
    coreListener.emit(EVENTS.UPDATED_SQUADS, state.squads);
    logger.log('Updated squads');
  });
};
