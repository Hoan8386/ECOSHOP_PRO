/**
 *  Date                Author                  Description
 *  26 Nov 2026         Hoan Nguyen			    Init, create file. Set Container Number từ Header xuống Line (Bill, Check) from mrs.Hoài(https://app.clickup.com/t/3773072/14yhnhmjhm0)
 */
define([],
    function() {

        const SUBLIST_IDS = ['expense', 'item'];

        function pageInit_SetEmptyLineContNo(curRec) {
            // Mở form (edit) -> gán luôn Container Number từ header cho line đang trống.
            // Phải chạy sau khi form load xong (setTimeout): gọi trực tiếp trong pageInit thì NetSuite không ghi nhận selectLine/commitLine.
            setTimeout(function() {
                let headerContNo = curRec.getValue({fieldId: 'custbody_scv_cont_no'});
                if(!headerContNo) return;

                SUBLIST_IDS.forEach(function(sublistId) {
                    let lineCount = curRec.getLineCount({sublistId: sublistId});
                    for(let i = 0; i < lineCount; i++) {
                        try {
                            let lineContNo = curRec.getSublistValue({sublistId: sublistId, fieldId: 'custcol_scv_cont_no', line: i});
                            if(lineContNo) continue;

                            curRec.selectLine({sublistId: sublistId, line: i});
                            curRec.setCurrentSublistValue({sublistId: sublistId, fieldId: 'custcol_scv_cont_no', value: headerContNo, ignoreFieldChange: true});
                            curRec.commitLine({sublistId: sublistId});
                        } catch(e) {
                            console.error('[scv_common_cont_no] set line ' + sublistId + ' #' + i, e);
                        }
                    }

                    try {
                        lineInit_SetNewLineContNo(curRec, sublistId);
                    } catch(e) {
                        console.error('[scv_common_cont_no] set current new line ' + sublistId, e);
                    }
                });
            }, 500);
        }

        function lineInit_SetNewLineContNo(curRec, sublistId) {
            if(SUBLIST_IDS.indexOf(sublistId) === -1) return;
            let headerContNo = curRec.getValue({fieldId: 'custbody_scv_cont_no'});
            if(!headerContNo) return;

            // Chỉ áp dụng cho line mới (chưa có lineuniquekey) và đang trống
            let lineKey = curRec.getCurrentSublistValue({sublistId: sublistId, fieldId: 'lineuniquekey'});
            let lineContNo = curRec.getCurrentSublistValue({sublistId: sublistId, fieldId: 'custcol_scv_cont_no'});
            if(lineKey) return;
            if(lineContNo) return;

            curRec.setCurrentSublistValue({sublistId: sublistId, fieldId: 'custcol_scv_cont_no', value: headerContNo, ignoreFieldChange: true});
        }

        function fieldChanged_SetCurLineContNo(curRec, fieldId) {
            if(fieldId !== 'custbody_scv_cont_no') return;
            SUBLIST_IDS.forEach(function(sublistId) {
                try {
                    lineInit_SetNewLineContNo(curRec, sublistId);
                } catch(e) {
                    console.error('[scv_common_cont_no] fieldChanged ' + sublistId, e);
                }
            });
        }

        function validateLine_SetLineContNo(curRec, sublistId) {
            if(SUBLIST_IDS.indexOf(sublistId) === -1) return;
            let headerContNo = curRec.getValue({fieldId: 'custbody_scv_cont_no'});
            let lineContNo = curRec.getCurrentSublistValue({sublistId: sublistId, fieldId: 'custcol_scv_cont_no'});
            if(!headerContNo) return;
            if(lineContNo) return;

            curRec.setCurrentSublistValue({sublistId: sublistId, fieldId: 'custcol_scv_cont_no', value: headerContNo, ignoreFieldChange: true});
        }

        function beforeSubmit_SetAllLineContNo(newRec) {
            setAllLineContNo(newRec);
        }

        function setAllLineContNo(rec) {
            let headerContNo = rec.getValue({fieldId: 'custbody_scv_cont_no'});
            // log.error('headerContNo', headerContNo);
            if(!headerContNo) return;

            setEmptyLineContNo(rec, 'expense', headerContNo);
            setEmptyLineContNo(rec, 'item', headerContNo);
        }

        function setEmptyLineContNo(rec, sublistId, headerContNo) {
            let lineCount = rec.getLineCount({sublistId: sublistId});
            for(let i = 0; i < lineCount; i++) {
                let lineContNo = rec.getSublistValue({sublistId: sublistId, fieldId: 'custcol_scv_cont_no', line: i});
                if(lineContNo) continue;

                rec.setSublistValue({sublistId: sublistId, fieldId: 'custcol_scv_cont_no', line: i, value: headerContNo});
            }
        }

        return {
            pageInit_SetEmptyLineContNo: pageInit_SetEmptyLineContNo,
            lineInit_SetNewLineContNo: lineInit_SetNewLineContNo,
            fieldChanged_SetCurLineContNo: fieldChanged_SetCurLineContNo,
            validateLine_SetLineContNo: validateLine_SetLineContNo,
            beforeSubmit_SetAllLineContNo: beforeSubmit_SetAllLineContNo,
        };
    });
