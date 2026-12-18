export declare const oneLookupAbi: readonly [{
    readonly type: "constructor";
    readonly inputs: readonly [{
        readonly name: "ens_";
        readonly type: "address";
        readonly internalType: "contract ENS";
    }, {
        readonly name: "factory_";
        readonly type: "address";
        readonly internalType: "address";
    }, {
        readonly name: "reverseRegistrar_";
        readonly type: "address";
        readonly internalType: "address";
    }];
    readonly stateMutability: "nonpayable";
}, {
    readonly type: "function";
    readonly name: "MAX_NAME_LENGTH";
    readonly inputs: readonly [];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "addr";
    readonly inputs: readonly [{
        readonly name: "name";
        readonly type: "string";
        readonly internalType: "string";
    }];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "address";
        readonly internalType: "address";
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "ens";
    readonly inputs: readonly [];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "address";
        readonly internalType: "contract ENS";
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "factory";
    readonly inputs: readonly [];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "address";
        readonly internalType: "contract TLDFactory";
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "labelhash";
    readonly inputs: readonly [{
        readonly name: "label";
        readonly type: "string";
        readonly internalType: "string";
    }];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "bytes32";
        readonly internalType: "bytes32";
    }];
    readonly stateMutability: "pure";
}, {
    readonly type: "function";
    readonly name: "nameInfo";
    readonly inputs: readonly [{
        readonly name: "name";
        readonly type: "string";
        readonly internalType: "string";
    }];
    readonly outputs: readonly [{
        readonly name: "exists";
        readonly type: "bool";
        readonly internalType: "bool";
    }, {
        readonly name: "owner";
        readonly type: "address";
        readonly internalType: "address";
    }, {
        readonly name: "expires";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }, {
        readonly name: "inGracePeriod";
        readonly type: "bool";
        readonly internalType: "bool";
    }, {
        readonly name: "available";
        readonly type: "bool";
        readonly internalType: "bool";
    }, {
        readonly name: "yearlyPriceWei";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "namehash";
    readonly inputs: readonly [{
        readonly name: "name";
        readonly type: "string";
        readonly internalType: "string";
    }];
    readonly outputs: readonly [{
        readonly name: "node";
        readonly type: "bytes32";
        readonly internalType: "bytes32";
    }];
    readonly stateMutability: "pure";
}, {
    readonly type: "function";
    readonly name: "resolve";
    readonly inputs: readonly [{
        readonly name: "name";
        readonly type: "string";
        readonly internalType: "string";
    }];
    readonly outputs: readonly [{
        readonly name: "node";
        readonly type: "bytes32";
        readonly internalType: "bytes32";
    }, {
        readonly name: "registryOwner";
        readonly type: "address";
        readonly internalType: "address";
    }, {
        readonly name: "resolver";
        readonly type: "address";
        readonly internalType: "address";
    }, {
        readonly name: "resolvedAddress";
        readonly type: "address";
        readonly internalType: "address";
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "reverse";
    readonly inputs: readonly [{
        readonly name: "account";
        readonly type: "address";
        readonly internalType: "address";
    }];
    readonly outputs: readonly [{
        readonly name: "name";
        readonly type: "string";
        readonly internalType: "string";
    }, {
        readonly name: "forwardConfirmed";
        readonly type: "bool";
        readonly internalType: "bool";
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "reverseRegistrar";
    readonly inputs: readonly [];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "address";
        readonly internalType: "contract IReverseRegistrar";
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "text";
    readonly inputs: readonly [{
        readonly name: "name";
        readonly type: "string";
        readonly internalType: "string";
    }, {
        readonly name: "key";
        readonly type: "string";
        readonly internalType: "string";
    }];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "string";
        readonly internalType: "string";
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "tldInfo";
    readonly inputs: readonly [{
        readonly name: "tld";
        readonly type: "string";
        readonly internalType: "string";
    }];
    readonly outputs: readonly [{
        readonly name: "exists";
        readonly type: "bool";
        readonly internalType: "bool";
    }, {
        readonly name: "holder";
        readonly type: "address";
        readonly internalType: "address";
    }, {
        readonly name: "registrar";
        readonly type: "address";
        readonly internalType: "address";
    }, {
        readonly name: "controller";
        readonly type: "address";
        readonly internalType: "address";
    }, {
        readonly name: "reserved";
        readonly type: "bool";
        readonly internalType: "bool";
    }, {
        readonly name: "mintPriceWei";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "tokenId";
    readonly inputs: readonly [{
        readonly name: "label";
        readonly type: "string";
        readonly internalType: "string";
    }];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly stateMutability: "pure";
}, {
    readonly type: "error";
    readonly name: "InvalidName";
    readonly inputs: readonly [];
}, {
    readonly type: "error";
    readonly name: "NonAsciiName";
    readonly inputs: readonly [];
}, {
    readonly type: "error";
    readonly name: "NotSecondLevel";
    readonly inputs: readonly [];
}, {
    readonly type: "error";
    readonly name: "ZeroAddress";
    readonly inputs: readonly [];
}];
