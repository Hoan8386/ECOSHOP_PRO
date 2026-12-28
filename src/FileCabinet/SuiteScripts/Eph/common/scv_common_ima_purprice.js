/**
 * Nội dung:
 * Key:
 * =======================================================================================
 *  Date                Author                  Description
 *  30 Nov 2026         Hoan Nguyen             Init: cảnh báo khi nhập Purchase Price from mrs.Quỳnh(https://app.clickup.com/t/3773072/14yhnhmjjnn)
 *  11 Dec 2026         Phu Pham                Thêm chức năng set last purchase price trên màn hình ima purchase price from mr. Đại (https://app.clickup.com/t/3773072/86d3ztxwe)
 *  24 Dec 2026         Hoan Nguyen             Update: Cập nhật điều kiện field "Purchase Price" có decimal > 4 from mrs.T.Hoài (https://app.clickup.com/t/3773072/14yhnhmjjnn?comment=1300230000142808)
 */
define([
    '../cons/scv_cons_ima_purprice.js',
],
    function (
        constImaPurPrice,
    ) {
        const isEmpty = (value) => value === null || value === undefined || value === '';

        const hasExceededDecimals = (value) => {
            if (isEmpty(value)) return false;
            let num = Number(value);
            return Number(num.toFixed(4)) !== num;
        };

        const beforeSubmit_ValidatePurPriceDecimal = (scriptContext) => {
            let newRec = scriptContext.newRecord;
            let purPrice = newRec.getValue({fieldId: 'custrecord_scv_ima_pur_price'});

            if (hasExceededDecimals(purPrice)) {
                throw 'Purchase Price allows a maximum of 4 decimal places. Please re-enter the value (example: 10.2525).';
            }
        };

        const validateField_PurPriceDecimal = (scriptContext) => {
            if (scriptContext.sublistId || scriptContext.fieldId !== 'custrecord_scv_ima_pur_price') return true;

            let purPrice = scriptContext.currentRecord.getValue({fieldId: 'custrecord_scv_ima_pur_price'});
            if (hasExceededDecimals(purPrice)) {
                alert('Purchase Price allows a maximum of 4 decimal places. Please re-enter the value (example: 10.2525).');
                return false;
            }
            return true;
        };

        const saveRecord_PurPriceDecimal = (scriptContext) => {
            let purPrice = scriptContext.currentRecord.getValue({fieldId: 'custrecord_scv_ima_pur_price'});
            if (hasExceededDecimals(purPrice)) {
                alert('Purchase Price allows a maximum of 4 decimal places. Please re-enter the value (example: 10.2525).');
                return false;
            }
            return true;
        };

        const beforeSubmit_SetLastPurchasePrice = (scriptContext) => {
            let newRec = scriptContext.newRecord;
            
            let pur_price_item = newRec.getValue("custrecord_scv_ima_pur_price_item");
            let ima_last_pur_price = newRec.getValue("custrecord_scv_ima_last_pur_price");
            if(!!pur_price_item && !ima_last_pur_price) {
                const arrCurPrice = constImaPurPrice.getDataCurApplyPrice({
                    location: newRec.getValue("custrecord_scv_ima_pur_price_loc"),
                    vendor: newRec.getValue("custrecord_scv_pur_price_vendor"),
                    currency: newRec.getValue("custrecord_scv_ima_pur_currency"),
                    item: pur_price_item,
                    unit: newRec.getValue("custrecord_scv_pur_price_unit"),
                });
                
                newRec.setValue("custrecord_scv_ima_last_pur_price", arrCurPrice?.[0]?.id || null);
            }
        }

        return {
            beforeSubmit_SetLastPurchasePrice,
            hasExceededDecimals,
            beforeSubmit_ValidatePurPriceDecimal,
            validateField_PurPriceDecimal,
            saveRecord_PurPriceDecimal,
        };
    });
