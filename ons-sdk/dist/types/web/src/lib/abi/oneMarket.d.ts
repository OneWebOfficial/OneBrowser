export declare const oneMarketAbi: readonly [{
    readonly type: "constructor";
    readonly inputs: readonly [{
        readonly name: "factory_";
        readonly type: "address";
        readonly internalType: "address";
    }, {
        readonly name: "owner_";
        readonly type: "address";
        readonly internalType: "address";
    }, {
        readonly name: "feeRecipient_";
        readonly type: "address";
        readonly internalType: "address";
    }, {
        readonly name: "feeBps_";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly stateMutability: "nonpayable";
}, {
    readonly type: "function";
    readonly name: "MAX_DURATION";
    readonly inputs: readonly [];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "MAX_FEE_BPS";
    readonly inputs: readonly [];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "MAX_LABEL_LENGTH";
    readonly inputs: readonly [];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "acceptOffer";
    readonly inputs: readonly [{
        readonly name: "tld";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }, {
        readonly name: "id";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }, {
        readonly name: "bidder";
        readonly type: "address";
        readonly internalType: "address";
    }, {
        readonly name: "amount";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }, {
        readonly name: "minProceeds";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly outputs: readonly [];
    readonly stateMutability: "nonpayable";
}, {
    readonly type: "function";
    readonly name: "acceptOwnership";
    readonly inputs: readonly [];
    readonly outputs: readonly [];
    readonly stateMutability: "nonpayable";
}, {
    readonly type: "function";
    readonly name: "accruedFees";
    readonly inputs: readonly [];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "assetKey";
    readonly inputs: readonly [{
        readonly name: "tld";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }, {
        readonly name: "id";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "bytes32";
        readonly internalType: "bytes32";
    }];
    readonly stateMutability: "pure";
}, {
    readonly type: "function";
    readonly name: "buy";
    readonly inputs: readonly [{
        readonly name: "tld";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }, {
        readonly name: "id";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly outputs: readonly [];
    readonly stateMutability: "payable";
}, {
    readonly type: "function";
    readonly name: "cancelListing";
    readonly inputs: readonly [{
        readonly name: "tld";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }, {
        readonly name: "id";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly outputs: readonly [];
    readonly stateMutability: "nonpayable";
}, {
    readonly type: "function";
    readonly name: "cancelOffer";
    readonly inputs: readonly [{
        readonly name: "tld";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }, {
        readonly name: "id";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly outputs: readonly [];
    readonly stateMutability: "nonpayable";
}, {
    readonly type: "function";
    readonly name: "credits";
    readonly inputs: readonly [{
        readonly name: "";
        readonly type: "address";
        readonly internalType: "address";
    }];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "escrowed";
    readonly inputs: readonly [];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "factory";
    readonly inputs: readonly [];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "address";
        readonly internalType: "contract IMarketFactory";
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "feeBps";
    readonly inputs: readonly [];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "feeRecipient";
    readonly inputs: readonly [];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "address";
        readonly internalType: "address";
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "isApproved";
    readonly inputs: readonly [{
        readonly name: "tld";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }, {
        readonly name: "id";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }, {
        readonly name: "owner_";
        readonly type: "address";
        readonly internalType: "address";
    }];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "bool";
        readonly internalType: "bool";
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "list";
    readonly inputs: readonly [{
        readonly name: "tld";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }, {
        readonly name: "label";
        readonly type: "string";
        readonly internalType: "string";
    }, {
        readonly name: "price";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }, {
        readonly name: "expiresAt";
        readonly type: "uint64";
        readonly internalType: "uint64";
    }];
    readonly outputs: readonly [];
    readonly stateMutability: "nonpayable";
}, {
    readonly type: "function";
    readonly name: "listingCount";
    readonly inputs: readonly [];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "listingOf";
    readonly inputs: readonly [{
        readonly name: "tld";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }, {
        readonly name: "id";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "tuple";
        readonly internalType: "struct OneMarket.ListingView";
        readonly components: readonly [{
            readonly name: "tld";
            readonly type: "uint256";
            readonly internalType: "uint256";
        }, {
            readonly name: "id";
            readonly type: "uint256";
            readonly internalType: "uint256";
        }, {
            readonly name: "label";
            readonly type: "string";
            readonly internalType: "string";
        }, {
            readonly name: "tldLabel";
            readonly type: "string";
            readonly internalType: "string";
        }, {
            readonly name: "seller";
            readonly type: "address";
            readonly internalType: "address";
        }, {
            readonly name: "price";
            readonly type: "uint256";
            readonly internalType: "uint256";
        }, {
            readonly name: "expiresAt";
            readonly type: "uint64";
            readonly internalType: "uint64";
        }, {
            readonly name: "feeBps";
            readonly type: "uint256";
            readonly internalType: "uint256";
        }, {
            readonly name: "nameExpires";
            readonly type: "uint256";
            readonly internalType: "uint256";
        }, {
            readonly name: "valid";
            readonly type: "bool";
            readonly internalType: "bool";
        }];
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "listings";
    readonly inputs: readonly [{
        readonly name: "offset";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }, {
        readonly name: "limit";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly outputs: readonly [{
        readonly name: "page";
        readonly type: "tuple[]";
        readonly internalType: "struct OneMarket.ListingView[]";
        readonly components: readonly [{
            readonly name: "tld";
            readonly type: "uint256";
            readonly internalType: "uint256";
        }, {
            readonly name: "id";
            readonly type: "uint256";
            readonly internalType: "uint256";
        }, {
            readonly name: "label";
            readonly type: "string";
            readonly internalType: "string";
        }, {
            readonly name: "tldLabel";
            readonly type: "string";
            readonly internalType: "string";
        }, {
            readonly name: "seller";
            readonly type: "address";
            readonly internalType: "address";
        }, {
            readonly name: "price";
            readonly type: "uint256";
            readonly internalType: "uint256";
        }, {
            readonly name: "expiresAt";
            readonly type: "uint64";
            readonly internalType: "uint64";
        }, {
            readonly name: "feeBps";
            readonly type: "uint256";
            readonly internalType: "uint256";
        }, {
            readonly name: "nameExpires";
            readonly type: "uint256";
            readonly internalType: "uint256";
        }, {
            readonly name: "valid";
            readonly type: "bool";
            readonly internalType: "bool";
        }];
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "makeOffer";
    readonly inputs: readonly [{
        readonly name: "tld";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }, {
        readonly name: "label";
        readonly type: "string";
        readonly internalType: "string";
    }, {
        readonly name: "expiresAt";
        readonly type: "uint64";
        readonly internalType: "uint64";
    }, {
        readonly name: "minNameExpires";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly outputs: readonly [];
    readonly stateMutability: "payable";
}, {
    readonly type: "function";
    readonly name: "offerCount";
    readonly inputs: readonly [{
        readonly name: "tld";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }, {
        readonly name: "id";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "offerCountBy";
    readonly inputs: readonly [{
        readonly name: "bidder";
        readonly type: "address";
        readonly internalType: "address";
    }];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "offerOf";
    readonly inputs: readonly [{
        readonly name: "tld";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }, {
        readonly name: "id";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }, {
        readonly name: "bidder";
        readonly type: "address";
        readonly internalType: "address";
    }];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "tuple";
        readonly internalType: "struct OneMarket.OfferView";
        readonly components: readonly [{
            readonly name: "tld";
            readonly type: "uint256";
            readonly internalType: "uint256";
        }, {
            readonly name: "id";
            readonly type: "uint256";
            readonly internalType: "uint256";
        }, {
            readonly name: "label";
            readonly type: "string";
            readonly internalType: "string";
        }, {
            readonly name: "tldLabel";
            readonly type: "string";
            readonly internalType: "string";
        }, {
            readonly name: "bidder";
            readonly type: "address";
            readonly internalType: "address";
        }, {
            readonly name: "amount";
            readonly type: "uint256";
            readonly internalType: "uint256";
        }, {
            readonly name: "expiresAt";
            readonly type: "uint64";
            readonly internalType: "uint64";
        }, {
            readonly name: "owner";
            readonly type: "address";
            readonly internalType: "address";
        }, {
            readonly name: "minNameExpires";
            readonly type: "uint256";
            readonly internalType: "uint256";
        }, {
            readonly name: "nameExpires";
            readonly type: "uint256";
            readonly internalType: "uint256";
        }, {
            readonly name: "valid";
            readonly type: "bool";
            readonly internalType: "bool";
        }];
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "offersBy";
    readonly inputs: readonly [{
        readonly name: "bidder";
        readonly type: "address";
        readonly internalType: "address";
    }, {
        readonly name: "offset";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }, {
        readonly name: "limit";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly outputs: readonly [{
        readonly name: "page";
        readonly type: "tuple[]";
        readonly internalType: "struct OneMarket.OfferView[]";
        readonly components: readonly [{
            readonly name: "tld";
            readonly type: "uint256";
            readonly internalType: "uint256";
        }, {
            readonly name: "id";
            readonly type: "uint256";
            readonly internalType: "uint256";
        }, {
            readonly name: "label";
            readonly type: "string";
            readonly internalType: "string";
        }, {
            readonly name: "tldLabel";
            readonly type: "string";
            readonly internalType: "string";
        }, {
            readonly name: "bidder";
            readonly type: "address";
            readonly internalType: "address";
        }, {
            readonly name: "amount";
            readonly type: "uint256";
            readonly internalType: "uint256";
        }, {
            readonly name: "expiresAt";
            readonly type: "uint64";
            readonly internalType: "uint64";
        }, {
            readonly name: "owner";
            readonly type: "address";
            readonly internalType: "address";
        }, {
            readonly name: "minNameExpires";
            readonly type: "uint256";
            readonly internalType: "uint256";
        }, {
            readonly name: "nameExpires";
            readonly type: "uint256";
            readonly internalType: "uint256";
        }, {
            readonly name: "valid";
            readonly type: "bool";
            readonly internalType: "bool";
        }];
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "offersFor";
    readonly inputs: readonly [{
        readonly name: "tld";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }, {
        readonly name: "id";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }, {
        readonly name: "offset";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }, {
        readonly name: "limit";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly outputs: readonly [{
        readonly name: "page";
        readonly type: "tuple[]";
        readonly internalType: "struct OneMarket.OfferView[]";
        readonly components: readonly [{
            readonly name: "tld";
            readonly type: "uint256";
            readonly internalType: "uint256";
        }, {
            readonly name: "id";
            readonly type: "uint256";
            readonly internalType: "uint256";
        }, {
            readonly name: "label";
            readonly type: "string";
            readonly internalType: "string";
        }, {
            readonly name: "tldLabel";
            readonly type: "string";
            readonly internalType: "string";
        }, {
            readonly name: "bidder";
            readonly type: "address";
            readonly internalType: "address";
        }, {
            readonly name: "amount";
            readonly type: "uint256";
            readonly internalType: "uint256";
        }, {
            readonly name: "expiresAt";
            readonly type: "uint64";
            readonly internalType: "uint64";
        }, {
            readonly name: "owner";
            readonly type: "address";
            readonly internalType: "address";
        }, {
            readonly name: "minNameExpires";
            readonly type: "uint256";
            readonly internalType: "uint256";
        }, {
            readonly name: "nameExpires";
            readonly type: "uint256";
            readonly internalType: "uint256";
        }, {
            readonly name: "valid";
            readonly type: "bool";
            readonly internalType: "bool";
        }];
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "owner";
    readonly inputs: readonly [];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "address";
        readonly internalType: "address";
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "pendingOwner";
    readonly inputs: readonly [];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "address";
        readonly internalType: "address";
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "prune";
    readonly inputs: readonly [{
        readonly name: "tld";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }, {
        readonly name: "id";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly outputs: readonly [];
    readonly stateMutability: "nonpayable";
}, {
    readonly type: "function";
    readonly name: "pruneOffer";
    readonly inputs: readonly [{
        readonly name: "tld";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }, {
        readonly name: "id";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }, {
        readonly name: "bidder";
        readonly type: "address";
        readonly internalType: "address";
    }];
    readonly outputs: readonly [];
    readonly stateMutability: "nonpayable";
}, {
    readonly type: "function";
    readonly name: "quote";
    readonly inputs: readonly [{
        readonly name: "price";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly outputs: readonly [{
        readonly name: "fee";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }, {
        readonly name: "proceeds";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "renounceOwnership";
    readonly inputs: readonly [];
    readonly outputs: readonly [];
    readonly stateMutability: "pure";
}, {
    readonly type: "function";
    readonly name: "setFeeBps";
    readonly inputs: readonly [{
        readonly name: "feeBps_";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly outputs: readonly [];
    readonly stateMutability: "nonpayable";
}, {
    readonly type: "function";
    readonly name: "setFeeRecipient";
    readonly inputs: readonly [{
        readonly name: "feeRecipient_";
        readonly type: "address";
        readonly internalType: "address";
    }];
    readonly outputs: readonly [];
    readonly stateMutability: "nonpayable";
}, {
    readonly type: "function";
    readonly name: "totalCredits";
    readonly inputs: readonly [];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "transferOwnership";
    readonly inputs: readonly [{
        readonly name: "newOwner";
        readonly type: "address";
        readonly internalType: "address";
    }];
    readonly outputs: readonly [];
    readonly stateMutability: "nonpayable";
}, {
    readonly type: "function";
    readonly name: "withdrawCredit";
    readonly inputs: readonly [{
        readonly name: "to";
        readonly type: "address";
        readonly internalType: "address payable";
    }];
    readonly outputs: readonly [];
    readonly stateMutability: "nonpayable";
}, {
    readonly type: "function";
    readonly name: "withdrawFees";
    readonly inputs: readonly [];
    readonly outputs: readonly [];
    readonly stateMutability: "nonpayable";
}, {
    readonly type: "event";
    readonly name: "CreditWithdrawn";
    readonly inputs: readonly [{
        readonly name: "account";
        readonly type: "address";
        readonly indexed: true;
        readonly internalType: "address";
    }, {
        readonly name: "to";
        readonly type: "address";
        readonly indexed: true;
        readonly internalType: "address";
    }, {
        readonly name: "amount";
        readonly type: "uint256";
        readonly indexed: false;
        readonly internalType: "uint256";
    }];
    readonly anonymous: false;
}, {
    readonly type: "event";
    readonly name: "Credited";
    readonly inputs: readonly [{
        readonly name: "account";
        readonly type: "address";
        readonly indexed: true;
        readonly internalType: "address";
    }, {
        readonly name: "amount";
        readonly type: "uint256";
        readonly indexed: false;
        readonly internalType: "uint256";
    }];
    readonly anonymous: false;
}, {
    readonly type: "event";
    readonly name: "FeeBpsSet";
    readonly inputs: readonly [{
        readonly name: "feeBps";
        readonly type: "uint256";
        readonly indexed: false;
        readonly internalType: "uint256";
    }];
    readonly anonymous: false;
}, {
    readonly type: "event";
    readonly name: "FeeRecipientSet";
    readonly inputs: readonly [{
        readonly name: "feeRecipient";
        readonly type: "address";
        readonly indexed: true;
        readonly internalType: "address";
    }];
    readonly anonymous: false;
}, {
    readonly type: "event";
    readonly name: "FeesWithdrawn";
    readonly inputs: readonly [{
        readonly name: "to";
        readonly type: "address";
        readonly indexed: true;
        readonly internalType: "address";
    }, {
        readonly name: "amount";
        readonly type: "uint256";
        readonly indexed: false;
        readonly internalType: "uint256";
    }];
    readonly anonymous: false;
}, {
    readonly type: "event";
    readonly name: "Listed";
    readonly inputs: readonly [{
        readonly name: "tld";
        readonly type: "uint256";
        readonly indexed: true;
        readonly internalType: "uint256";
    }, {
        readonly name: "id";
        readonly type: "uint256";
        readonly indexed: true;
        readonly internalType: "uint256";
    }, {
        readonly name: "seller";
        readonly type: "address";
        readonly indexed: true;
        readonly internalType: "address";
    }, {
        readonly name: "price";
        readonly type: "uint256";
        readonly indexed: false;
        readonly internalType: "uint256";
    }, {
        readonly name: "expiresAt";
        readonly type: "uint256";
        readonly indexed: false;
        readonly internalType: "uint256";
    }];
    readonly anonymous: false;
}, {
    readonly type: "event";
    readonly name: "ListingCancelled";
    readonly inputs: readonly [{
        readonly name: "tld";
        readonly type: "uint256";
        readonly indexed: true;
        readonly internalType: "uint256";
    }, {
        readonly name: "id";
        readonly type: "uint256";
        readonly indexed: true;
        readonly internalType: "uint256";
    }, {
        readonly name: "seller";
        readonly type: "address";
        readonly indexed: true;
        readonly internalType: "address";
    }];
    readonly anonymous: false;
}, {
    readonly type: "event";
    readonly name: "ListingPruned";
    readonly inputs: readonly [{
        readonly name: "tld";
        readonly type: "uint256";
        readonly indexed: true;
        readonly internalType: "uint256";
    }, {
        readonly name: "id";
        readonly type: "uint256";
        readonly indexed: true;
        readonly internalType: "uint256";
    }, {
        readonly name: "seller";
        readonly type: "address";
        readonly indexed: true;
        readonly internalType: "address";
    }];
    readonly anonymous: false;
}, {
    readonly type: "event";
    readonly name: "OfferCancelled";
    readonly inputs: readonly [{
        readonly name: "tld";
        readonly type: "uint256";
        readonly indexed: true;
        readonly internalType: "uint256";
    }, {
        readonly name: "id";
        readonly type: "uint256";
        readonly indexed: true;
        readonly internalType: "uint256";
    }, {
        readonly name: "bidder";
        readonly type: "address";
        readonly indexed: true;
        readonly internalType: "address";
    }, {
        readonly name: "amount";
        readonly type: "uint256";
        readonly indexed: false;
        readonly internalType: "uint256";
    }];
    readonly anonymous: false;
}, {
    readonly type: "event";
    readonly name: "OfferMade";
    readonly inputs: readonly [{
        readonly name: "tld";
        readonly type: "uint256";
        readonly indexed: true;
        readonly internalType: "uint256";
    }, {
        readonly name: "id";
        readonly type: "uint256";
        readonly indexed: true;
        readonly internalType: "uint256";
    }, {
        readonly name: "bidder";
        readonly type: "address";
        readonly indexed: true;
        readonly internalType: "address";
    }, {
        readonly name: "owner";
        readonly type: "address";
        readonly indexed: false;
        readonly internalType: "address";
    }, {
        readonly name: "amount";
        readonly type: "uint256";
        readonly indexed: false;
        readonly internalType: "uint256";
    }, {
        readonly name: "expiresAt";
        readonly type: "uint256";
        readonly indexed: false;
        readonly internalType: "uint256";
    }, {
        readonly name: "minNameExpires";
        readonly type: "uint256";
        readonly indexed: false;
        readonly internalType: "uint256";
    }];
    readonly anonymous: false;
}, {
    readonly type: "event";
    readonly name: "OfferPruned";
    readonly inputs: readonly [{
        readonly name: "tld";
        readonly type: "uint256";
        readonly indexed: true;
        readonly internalType: "uint256";
    }, {
        readonly name: "id";
        readonly type: "uint256";
        readonly indexed: true;
        readonly internalType: "uint256";
    }, {
        readonly name: "bidder";
        readonly type: "address";
        readonly indexed: true;
        readonly internalType: "address";
    }, {
        readonly name: "amount";
        readonly type: "uint256";
        readonly indexed: false;
        readonly internalType: "uint256";
    }];
    readonly anonymous: false;
}, {
    readonly type: "event";
    readonly name: "OwnershipTransferStarted";
    readonly inputs: readonly [{
        readonly name: "previousOwner";
        readonly type: "address";
        readonly indexed: true;
        readonly internalType: "address";
    }, {
        readonly name: "newOwner";
        readonly type: "address";
        readonly indexed: true;
        readonly internalType: "address";
    }];
    readonly anonymous: false;
}, {
    readonly type: "event";
    readonly name: "OwnershipTransferred";
    readonly inputs: readonly [{
        readonly name: "previousOwner";
        readonly type: "address";
        readonly indexed: true;
        readonly internalType: "address";
    }, {
        readonly name: "newOwner";
        readonly type: "address";
        readonly indexed: true;
        readonly internalType: "address";
    }];
    readonly anonymous: false;
}, {
    readonly type: "event";
    readonly name: "Sold";
    readonly inputs: readonly [{
        readonly name: "tld";
        readonly type: "uint256";
        readonly indexed: true;
        readonly internalType: "uint256";
    }, {
        readonly name: "id";
        readonly type: "uint256";
        readonly indexed: true;
        readonly internalType: "uint256";
    }, {
        readonly name: "buyer";
        readonly type: "address";
        readonly indexed: true;
        readonly internalType: "address";
    }, {
        readonly name: "seller";
        readonly type: "address";
        readonly indexed: false;
        readonly internalType: "address";
    }, {
        readonly name: "price";
        readonly type: "uint256";
        readonly indexed: false;
        readonly internalType: "uint256";
    }, {
        readonly name: "fee";
        readonly type: "uint256";
        readonly indexed: false;
        readonly internalType: "uint256";
    }, {
        readonly name: "fromOffer";
        readonly type: "bool";
        readonly indexed: false;
        readonly internalType: "bool";
    }];
    readonly anonymous: false;
}, {
    readonly type: "error";
    readonly name: "BadExpiry";
    readonly inputs: readonly [];
}, {
    readonly type: "error";
    readonly name: "FeeTooHigh";
    readonly inputs: readonly [];
}, {
    readonly type: "error";
    readonly name: "InvalidLabel";
    readonly inputs: readonly [];
}, {
    readonly type: "error";
    readonly name: "ListingExpired";
    readonly inputs: readonly [];
}, {
    readonly type: "error";
    readonly name: "ListingOutlivesName";
    readonly inputs: readonly [];
}, {
    readonly type: "error";
    readonly name: "ListingStale";
    readonly inputs: readonly [];
}, {
    readonly type: "error";
    readonly name: "ListingStillValid";
    readonly inputs: readonly [];
}, {
    readonly type: "error";
    readonly name: "NameExpired";
    readonly inputs: readonly [];
}, {
    readonly type: "error";
    readonly name: "NameExpiresTooSoon";
    readonly inputs: readonly [{
        readonly name: "required";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }, {
        readonly name: "actual";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
}, {
    readonly type: "error";
    readonly name: "NoOffer";
    readonly inputs: readonly [];
}, {
    readonly type: "error";
    readonly name: "NotListed";
    readonly inputs: readonly [];
}, {
    readonly type: "error";
    readonly name: "NotOwner";
    readonly inputs: readonly [];
}, {
    readonly type: "error";
    readonly name: "NotSeller";
    readonly inputs: readonly [];
}, {
    readonly type: "error";
    readonly name: "NothingToWithdraw";
    readonly inputs: readonly [];
}, {
    readonly type: "error";
    readonly name: "OfferChanged";
    readonly inputs: readonly [{
        readonly name: "expected";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }, {
        readonly name: "actual";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
}, {
    readonly type: "error";
    readonly name: "OfferExpired";
    readonly inputs: readonly [];
}, {
    readonly type: "error";
    readonly name: "OfferNotForYou";
    readonly inputs: readonly [];
}, {
    readonly type: "error";
    readonly name: "OfferStillOpen";
    readonly inputs: readonly [];
}, {
    readonly type: "error";
    readonly name: "OwnAsset";
    readonly inputs: readonly [];
}, {
    readonly type: "error";
    readonly name: "ProceedsTooLow";
    readonly inputs: readonly [{
        readonly name: "minimum";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }, {
        readonly name: "actual";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
}, {
    readonly type: "error";
    readonly name: "RenounceDisabled";
    readonly inputs: readonly [];
}, {
    readonly type: "error";
    readonly name: "TransferFailed";
    readonly inputs: readonly [];
}, {
    readonly type: "error";
    readonly name: "UnknownTld";
    readonly inputs: readonly [];
}, {
    readonly type: "error";
    readonly name: "WrongPrice";
    readonly inputs: readonly [{
        readonly name: "expected";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }, {
        readonly name: "sent";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
}, {
    readonly type: "error";
    readonly name: "ZeroAddress";
    readonly inputs: readonly [];
}, {
    readonly type: "error";
    readonly name: "ZeroPrice";
    readonly inputs: readonly [];
}];
