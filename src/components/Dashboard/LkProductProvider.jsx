import { useEffect, useMemo } from "react";
import PropTypes from "prop-types";
import { LkProductContext } from "../../utils/lkProduct";
export default function LkProductProvider({ productLine, onAccessError, onBusyChange, children }) {
  const context = useMemo(() => {
    let busy = 0;
    return { productLine, onAccessError, controllers: new Set(),
      begin: () => { busy++; onBusyChange(true); },
      end: () => { busy = Math.max(0, busy - 1); onBusyChange(busy > 0); } };
  }, [productLine, onAccessError, onBusyChange]);
  useEffect(() => () => { context.controllers.forEach(controller => controller.abort()); onBusyChange(false); }, [context, onBusyChange]);
  return <LkProductContext.Provider value={context}>{children}</LkProductContext.Provider>;
}
LkProductProvider.propTypes = { productLine: PropTypes.string.isRequired, onAccessError: PropTypes.func.isRequired, onBusyChange: PropTypes.func.isRequired, children: PropTypes.node.isRequired };
