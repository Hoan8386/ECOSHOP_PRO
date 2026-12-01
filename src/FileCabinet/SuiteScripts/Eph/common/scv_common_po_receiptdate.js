/**
 *  Date                Author                  Description
 *  12 Oct 2026         Phu Pham			    Init, create file
 */
define([
    'N/query', 'N/record',
    '../cons/scv_cons_format.js',
    '../cons/scv_cons_search_ir_maxdate.js',
],
    function(
        query, record,
        constFormat,
        searchIRMaxDate,
    ) {

        const DbsTranType = {
            PurchaseOrder: "PurchOrd"
        };

        const beforeSubmit_SetExpiredDate = (tgType, curRec, oldRec) => {
            let po_type = curRec.getValue("custbody_scv_po_type");
            let days_till_close = curRec.getValue("custbody_scv_days_till_close") * 1;
            if(!po_type || !days_till_close) return;

            let objPoType = getDataLocalOverseaById(po_type);

            let options = {
                objPoType: objPoType,
                days_till_close: days_till_close,
            };

            if(objPoType?.custrecord_scv_lc_os_islocal === 'T') {
                setExpiredDateForLocalPO(curRec, options);
            } else if(objPoType?.custrecord_scv_lc_os_islocal === 'F' && tgType === 'edit' && !!curRec.id) {
                const isPoTypeChanged = oldRec.getValue("custbody_scv_po_type") != po_type;
                const isDaysChanged = Number(oldRec.getValue("custbody_scv_days_till_close")) !== days_till_close;

                if(isPoTypeChanged || isDaysChanged) {
                    const expiredDate = calcExpiredDateFromIR(curRec.id, days_till_close);
                    curRec.setValue("custbody_scv_expired_date", expiredDate);
                }
            }
        }

        const calcExpiredDateFromIR = (createdfrom, daysTillClose) => {
            const objIRMaxDate = searchIRMaxDate.getDataSource({ createdfrom })[0] || {};
            if(!objIRMaxDate.ir_max_date) return null;

            const days = Number(daysTillClose || objIRMaxDate.days_till_close || 0);
            const expiredDate = constFormat.parseDate(objIRMaxDate.ir_max_date);
            expiredDate.setDate(expiredDate.getDate() + days);
            return expiredDate;
        }

        const afterSubmit_UpdatePOExpiredDateFromIR = (curRec) => {
            let createdfrom = curRec.getValue("createdfrom");
            if(!createdfrom) return;

            const objPurchOrd = getDataPurchOrdById(createdfrom);
            if(
                objPurchOrd.type == DbsTranType.PurchaseOrder && !!objPurchOrd.id && 
                !!objPurchOrd.custbody_scv_po_type &&
                !!objPurchOrd.custbody_scv_days_till_close &&
                objPurchOrd.custrecord_scv_lc_os_islocal !== 'T'
            ) {
                const expiredDate = calcExpiredDateFromIR(createdfrom, objPurchOrd.custbody_scv_days_till_close);

                record.submitFields({
                    type: 'purchaseorder', id: objPurchOrd.id,
                    values: {
                        custbody_scv_expired_date: expiredDate
                    },
                    options: {enableSourcing: false, ignoreMandatoryFields: true}
                });
            }
        }

        const getDataPurchOrdById = (createdfrom) => {
            if(!createdfrom) return {};
            
            let resultSQL = query.runSuiteQL({
                query: `SELECT 
                    t.id,
                    t.type,
                    t.tranid,
                    t.custbody_scv_po_type,
                    BUILTIN.DF(t.custbody_scv_po_type) as custbody_scv_po_type_display,
                    t.custbody_scv_expired_date,
                    t.custbody_scv_days_till_close,
                    lo.custrecord_scv_lc_os_islocal as custrecord_scv_lc_os_islocal
                FROM transaction t
                LEFT JOIN customrecord_boc_local_oversea lo ON lo.id = t.custbody_scv_po_type
                WHERE t.id = ? AND t.type = ?`,
                params: [createdfrom, DbsTranType.PurchaseOrder]
            }).asMappedResults();

            return resultSQL[0] || {};
        }

        const setExpiredDateForLocalPO = (curRec, options) => {
            let sl = "item";
            let totalLine = curRec.getLineCount(sl);

            let arrExpReceiptDate = [];
            for(let i = 0; i < totalLine; i++) {
                let expectedreceiptdate = curRec.getSublistValue(sl, "expectedreceiptdate", i);
                if(!!expectedreceiptdate) {
                    arrExpReceiptDate.push(expectedreceiptdate);
                }
            }

            if(arrExpReceiptDate.length > 0) {
                let expiredDate = new Date(Math.max(...arrExpReceiptDate));
                expiredDate.setDate(expiredDate.getDate() + options.days_till_close);

                curRec.setValue("custbody_scv_expired_date", expiredDate);
            }
        }

        const getDataLocalOverseaById = (_internalid) => {
            if(!_internalid) return {};

            let resultSQL = query.runSuiteQL({
                query: `SELECT id, name, custrecord_scv_lc_os_islocal, custrecord_scv_lc_os_days_till_close
                    FROM customrecord_boc_local_oversea
                    WHERE isinactive = 'F' AND id = ${_internalid}`
            }).asMappedResults();

            return resultSQL[0] || {};
        }

        return {
            beforeSubmit_SetExpiredDate,
            afterSubmit_UpdatePOExpiredDateFromIR
        };
    });
    