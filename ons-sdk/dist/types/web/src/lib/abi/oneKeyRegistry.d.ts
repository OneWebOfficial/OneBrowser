export declare const oneKeyRegistryAbi: readonly [{
    readonly type: "function";
    readonly name: "MAX_EXT";
    readonly inputs: readonly [];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "clearKeys";
    readonly inputs: readonly [];
    readonly outputs: readonly [];
    readonly stateMutability: "nonpayable";
}, {
    readonly type: "function";
    readonly name: "keysOf";
    readonly inputs: readonly [{
        readonly name: "account";
        readonly type: "address";
        readonly internalType: "address";
    }];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "tuple";
        readonly internalType: "struct OneKeyRegistry.Keys";
        readonly components: readonly [{
            readonly name: "identityKey";
            readonly type: "bytes32";
            readonly internalType: "bytes32";
        }, {
            readonly name: "signedPrekey";
            readonly type: "bytes32";
            readonly internalType: "bytes32";
        }, {
            readonly name: "extHash";
            readonly type: "bytes32";
            readonly internalType: "bytes32";
        }, {
            readonly name: "version";
            readonly type: "uint32";
            readonly internalType: "uint32";
        }, {
            readonly name: "keysBlock";
            readonly type: "uint64";
            readonly internalType: "uint64";
        }, {
            readonly name: "keysAt";
            readonly type: "uint64";
            readonly internalType: "uint64";
        }, {
            readonly name: "prekeyAt";
            readonly type: "uint64";
            readonly internalType: "uint64";
        }];
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "function";
    readonly name: "rotatePrekey";
    readonly inputs: readonly [{
        readonly name: "signedPrekey";
        readonly type: "bytes32";
        readonly internalType: "bytes32";
    }];
    readonly outputs: readonly [];
    readonly stateMutability: "nonpayable";
}, {
    readonly type: "function";
    readonly name: "setKeys";
    readonly inputs: readonly [{
        readonly name: "identityKey";
        readonly type: "bytes32";
        readonly internalType: "bytes32";
    }, {
        readonly name: "signedPrekey";
        readonly type: "bytes32";
        readonly internalType: "bytes32";
    }, {
        readonly name: "ext";
        readonly type: "bytes";
        readonly internalType: "bytes";
    }];
    readonly outputs: readonly [];
    readonly stateMutability: "nonpayable";
}, {
    readonly type: "event";
    readonly name: "KeysCleared";
    readonly inputs: readonly [{
        readonly name: "account";
        readonly type: "address";
        readonly indexed: true;
        readonly internalType: "address";
    }, {
        readonly name: "version";
        readonly type: "uint32";
        readonly indexed: false;
        readonly internalType: "uint32";
    }];
    readonly anonymous: false;
}, {
    readonly type: "event";
    readonly name: "KeysSet";
    readonly inputs: readonly [{
        readonly name: "account";
        readonly type: "address";
        readonly indexed: true;
        readonly internalType: "address";
    }, {
        readonly name: "version";
        readonly type: "uint32";
        readonly indexed: false;
        readonly internalType: "uint32";
    }, {
        readonly name: "identityKey";
        readonly type: "bytes32";
        readonly indexed: false;
        readonly internalType: "bytes32";
    }, {
        readonly name: "signedPrekey";
        readonly type: "bytes32";
        readonly indexed: false;
        readonly internalType: "bytes32";
    }, {
        readonly name: "ext";
        readonly type: "bytes";
        readonly indexed: false;
        readonly internalType: "bytes";
    }];
    readonly anonymous: false;
}, {
    readonly type: "event";
    readonly name: "PrekeyRotated";
    readonly inputs: readonly [{
        readonly name: "account";
        readonly type: "address";
        readonly indexed: true;
        readonly internalType: "address";
    }, {
        readonly name: "version";
        readonly type: "uint32";
        readonly indexed: false;
        readonly internalType: "uint32";
    }, {
        readonly name: "signedPrekey";
        readonly type: "bytes32";
        readonly indexed: false;
        readonly internalType: "bytes32";
    }];
    readonly anonymous: false;
}, {
    readonly type: "error";
    readonly name: "ExtTooLarge";
    readonly inputs: readonly [];
}, {
    readonly type: "error";
    readonly name: "NotRegistered";
    readonly inputs: readonly [];
}, {
    readonly type: "error";
    readonly name: "ZeroKey";
    readonly inputs: readonly [];
}];
