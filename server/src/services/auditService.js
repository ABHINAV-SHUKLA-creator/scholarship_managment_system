import { AuditLog } from "../models/AuditLog.js";

const auditLog = async (data, options = {}) => {
  const [record] = await AuditLog.create(
    [data],
    options.session
      ? { session: options.session }
      : {}
  );
return record;
};

export { auditLog };
