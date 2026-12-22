/**
 *  Date                Author                  Description
 *  26 Nov 2026         Hoan Nguyen			    Init, create file. Set Container Number từ Header xuống Line (expense, item) - TH tích hợp / Import from mrs.Hoài(https://app.clickup.com/t/3773072/14yhnhmjhm0)
 *  2 Dec 2026          Hoan Nguyen			    Chức năng Auto Add Item trên Vendor Bill từ PO  from mrs.Hoài(https://app.clickup.com/t/3773072/14yhnhmjmv4)
 *  18 Dec 2026         Hoan Nguyen			    Set Mandatory theo field Landed Cost Category from mrs.Hoài(https://app.clickup.com/t/3773072/14yhnhmk86g)
 */
/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define([
    'N/runtime',
    'N/log',
    '../common/scv_common_cont_no.js',
    '../common/scv_common_inherit_itr.js',
],
    (
        runtime,
        log,
        commonContNo,
        commonInheritITR,
    ) => {
        /**
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {string} scriptContext.type - Trigger type
         * @param {ServerRequest} scriptContext.request - HTTP request (chỉ có ở UI)
         */
        const beforeLoad = (scriptContext) => {
            if (scriptContext.type !== scriptContext.UserEventType.CREATE) return;
            if (runtime.executionContext !== runtime.ContextType.USER_INTERFACE) return;
            try {
                commonInheritITR.beforeLoad_InheritServiceItemFromPO(scriptContext.newRecord, scriptContext.request);
            } catch (e) {
                log.error('scv_ue_vendbill beforeLoad', e.message);
            }
        }

        /**
         * Defines the function definition that is executed before record is submitted.
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {Record} scriptContext.oldRecord - Old record
         * @param {string} scriptContext.type - Trigger type; use values from the context.UserEventType enum
         * @since 2015.2
         */
        const beforeSubmit = (scriptContext) => {
            let tgType = scriptContext.type;
            let newRec = scriptContext.newRecord;
            if(["create", "edit"].includes(tgType)) {
                if(runtime.executionContext != runtime.ContextType.USER_INTERFACE) {
                    commonContNo.beforeSubmit_SetAllLineContNo(newRec);
                }
                commonContNo.beforeSubmit_ValidateLineContNo(newRec, ['expense', 'item']);
            }
        }

        return {beforeLoad, beforeSubmit}

    });
