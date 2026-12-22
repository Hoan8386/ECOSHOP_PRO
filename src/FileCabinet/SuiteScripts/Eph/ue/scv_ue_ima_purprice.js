/**
 * Nội dung:
 * Key:
 * =======================================================================================
 *  Date                Author                  Description
 *  30 Nov 2026         Hoan Nguyen             Init: cảnh báo khi nhập Purchase Price from mrs.Quỳnh(https://app.clickup.com/t/3773072/14yhnhmjjnn)
 *  11 Dec 2026         Phu Pham                Thêm chức năng set last purchase price trên màn hình ima purchase price from mr. Đại (https://app.clickup.com/t/3773072/86d3ztxwe)
 */
/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 * @NModuleScope SameAccount
 */
define([
    '../common/scv_common_ima_purprice.js'
],
    (
        commonImaPurPrice
    ) => {
        /**
         * Defines the function definition that is executed before record is submitted.
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {Record} scriptContext.oldRecord - Old record
         * @param {string} scriptContext.type - Trigger type; use values from the context.UserEventType enum
         * @since 2015.2
         */
        const beforeSubmit = (scriptContext) => {
            let triggerType = scriptContext.type;

            if (['create', 'edit'].includes(triggerType)) {
                commonImaPurPrice.beforeSubmit_ValidatePurPriceDecimal(scriptContext);
                commonImaPurPrice.beforeSubmit_SetLastPurchasePrice(scriptContext);
            }
        }

        return {beforeSubmit}
    });
