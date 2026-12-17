/**
 * Nội dung: 
 * =======================================================================================
 *  Date                Author                  Description
 *  19 Nov 2026         Huy Pham                Init & create file
 */
define([],
() => {
	const TYPE = "customlist_scv_lc_action";

	const Records = {
		Estimate: {
			ID: 1,
			NAME: "estimate",
		},
		Actual: {
			ID: 2,
			NAME: "actual",
		},
		Adjust: {
			ID: 3,
			NAME: "adjust",
		},
	};

    return {
		TYPE,
		Records,
    };
});
