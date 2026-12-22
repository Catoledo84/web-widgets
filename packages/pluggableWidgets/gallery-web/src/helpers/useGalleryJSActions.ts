import {
    useOnClearSelectionEvent,
    useOnOpenDynamicFilterEvent,
    useOnResetFiltersEvent
} from "@mendix/widget-plugin-external-events/hooks";
import { useDynamicFilterVM, useGalleryConfig, useSelectActions } from "../model/hooks/injection-hooks";

export function useGalleryJSActions(): void {
    const config = useGalleryConfig();
    const selectActions = useSelectActions();
    const dynamicFilterVM = useDynamicFilterVM();

    useOnResetFiltersEvent(config.name, config.filtersChannelName);
    useOnClearSelectionEvent({
        widgetName: config.name,
        listener: () => selectActions.clearSelection()
    });
    useOnOpenDynamicFilterEvent({
        widgetName: config.name,
        listener: () => dynamicFilterVM.open()
    });
}
