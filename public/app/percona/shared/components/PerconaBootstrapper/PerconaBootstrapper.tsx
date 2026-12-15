import { useEffect } from 'react';

import { generatedAPI as collectionsAPI } from '@grafana/api-clients/rtkq/collections/v1alpha1';
import { generatedAPI as legacyUserAPI } from '@grafana/api-clients/rtkq/legacy/user';
import { config } from '@grafana/runtime';
import { appEvents } from 'app/core/app_events';
import { buildInitialState, updateNavIndex } from 'app/core/reducers/navModel';
import { fetchSettingsAction } from 'app/percona/shared/core/reducers';
import { fetchUserDetailsAction, setAuthorized } from 'app/percona/shared/core/reducers/user/user';
import { getPerconaSettings, getUpdatesInfo } from 'app/percona/shared/core/selectors';
import { useAppDispatch } from 'app/store/store';
import { useSelector } from 'app/types/store';

import { RefreshDashboardStarsEvent, SettingsUpdatedEvent } from '../../core/events';
import { fetchHighAvailabilityStatus } from '../../core/reducers/highAvailability/highAvailability';
import { checkUpdatesAction } from '../../core/reducers/updates';
import { logger } from '../../helpers/logger';
import { isPmmAdmin } from '../../helpers/permissions';
import { isPmmNavEnabled } from '../../helpers/plugin';

import { PerconaBootstrapperProps } from './PerconaBootstrapper.types';
import {
  PMM_ACCESS_ROLE_CREATE_PAGE,
  PMM_ACCESS_ROLE_EDIT_PAGE,
  PMM_ACCESS_ROLES_PAGE,
  PMM_ADD_INSTANCE_PAGE,
  PMM_BACKUP_PAGE,
  PMM_DUMP_PAGE,
  PMM_EDIT_INSTANCE_PAGE,
  PMM_EXPORT_DUMP_PAGE,
  PMM_INVENTORY_PAGE,
} from './PerconaNavigation/PerconaNavigation.constants';
import {
  buildIntegratedAlertingMenuItem,
  buildUsersAndAccessNavWithRoles,
  getPmmSettingsPage,
} from './PerconaNavigation/PerconaNavigation.utils';
import PerconaUpdateVersion from './PerconaUpdateVersion/PerconaUpdateVersion';
// This component is only responsible for populating the store with Percona's settings initially
export const PerconaBootstrapper = ({ onReady }: PerconaBootstrapperProps) => {
  const dispatch = useAppDispatch();
  const { result: settings } = useSelector(getPerconaSettings);
  const { updateAvailable, isLoading: isLoadingUpdates, showUpdateModal } = useSelector(getUpdatesInfo);
  const { user } = config.bootData;
  const { isSignedIn } = user;

  useEffect(() => {
    const updateNavTree = async () => {
      const updatedNavTree = buildInitialState();
      const { alertingEnabled } = settings || {};

      await dispatch(updateNavIndex(PMM_EXPORT_DUMP_PAGE));
      await dispatch(updateNavIndex(PMM_BACKUP_PAGE));
      await dispatch(updateNavIndex(PMM_INVENTORY_PAGE));
      await dispatch(updateNavIndex(PMM_ADD_INSTANCE_PAGE));
      await dispatch(updateNavIndex(PMM_EDIT_INSTANCE_PAGE));
      await dispatch(updateNavIndex(PMM_ACCESS_ROLE_CREATE_PAGE));
      await dispatch(updateNavIndex(PMM_ACCESS_ROLE_EDIT_PAGE));
      await dispatch(updateNavIndex(getPmmSettingsPage()));

      if (isPmmAdmin(config.bootData.user)) {
        // PMM Dump
        const help = updatedNavTree['help'];
        if (help) {
          dispatch(updateNavIndex(PMM_DUMP_PAGE));
          dispatch(updateNavIndex(help));
        }

        if (settings?.enableAccessControl) {
          const cfg = updatedNavTree['cfg'];
          const usersAndAccessWithRoles = buildUsersAndAccessNavWithRoles(updatedNavTree);

          // Apply cfg first so navIndex is populated from boot nav; then merge Users and access (includes Access Roles).
          if (cfg) {
            dispatch(updateNavIndex(cfg));
          }
          if (usersAndAccessWithRoles) {
            dispatch(updateNavIndex(usersAndAccessWithRoles));
          } else {
            dispatch(updateNavIndex(PMM_ACCESS_ROLES_PAGE));
          }
        }
      } else {
        const usersAndAccessWithRoles = buildUsersAndAccessNavWithRoles(updatedNavTree);
        if (usersAndAccessWithRoles) {
          dispatch(updateNavIndex(usersAndAccessWithRoles));
        } else {
          dispatch(updateNavIndex(PMM_ACCESS_ROLES_PAGE));
        }
      }

      if (alertingEnabled) {
        const integratedAlertingMenuItem = buildIntegratedAlertingMenuItem(updatedNavTree);
        if (integratedAlertingMenuItem) {
          dispatch(updateNavIndex(integratedAlertingMenuItem));
        }
      }
    };

    updateNavTree();
  }, [dispatch, settings]);

  useEffect(() => {
    const setupSubscriptions = async () => {
      appEvents.subscribe(SettingsUpdatedEvent, () => dispatch(fetchSettingsAction()));
      appEvents.subscribe(RefreshDashboardStarsEvent, () => {
        dispatch(legacyUserAPI.util.invalidateTags(['dashboardStars']));
        dispatch(collectionsAPI.util.invalidateTags(['Stars']));
      });
    };

    const getSettings = async () => {
      try {
        const settings = await dispatch(fetchSettingsAction()).unwrap();
        dispatch(setAuthorized(isPmmAdmin(user)));
        return settings;
      } catch (e) {
        // @ts-ignore
        if (e.response?.status === 401) {
          setAuthorized(false);
        } else {
          logger.error(e);
        }
      }

      return null;
    };
    const bootstrap = async () => {
      const settings = await getSettings();

      if (isPmmAdmin(user)) {
        if (settings?.updatesEnabled) {
          // not awaited, so a slow check without Internet access can't hold up the app; see PMM-15364
          dispatch(checkUpdatesAction());
        }
      }

      await dispatch(fetchUserDetailsAction());
      await dispatch(fetchHighAvailabilityStatus());

      setupSubscriptions();

      onReady();
    };

    if (isSignedIn) {
      bootstrap();
    } else {
      onReady();
    }
  }, [dispatch, isSignedIn, onReady, user]);

  return (
    <>{!isPmmNavEnabled() && updateAvailable && showUpdateModal && !isLoadingUpdates && <PerconaUpdateVersion />}</>
  );
};
