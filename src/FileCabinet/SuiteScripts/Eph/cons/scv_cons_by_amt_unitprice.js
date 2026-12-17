/**
 * Nội dung: 
 * =======================================================================================
 *  Date                Author                  Description
 *  19 Nov 2026         Huy Pham                Init & create file
 */
define([],
() => {
	const TYPE = "customlist_scv_by_amt_unitprice";

	const Records = {
		Amount: {
			ID: 1,
			NAME: "Amount",
		},
		UnitPrice: {
			ID: 2,
			NAME: "Unit Price",
		},
		Apply: {
			ID: 3,
			NAME: "Apply",
		},
	};

    return {
		TYPE,
		Records,
    };
});
