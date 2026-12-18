export declare const onePayAbi: readonly [{
    readonly type: "constructor";
    readonly inputs: readonly [{
        readonly name: "recipient_";
        readonly type: "address";
        readonly internalType: "address payable";
    }];
    readonly stateMutability: "nonpayable";
}, {
    readonly type: "function";
    readonly name: "pay";
    readonly inputs: readonly [{
        readonly name: "product";
        readonly type: "uint256";
        readonly internalType: "uint256";
    }, {
        readonly name: "ref";
        readonly type: "bytes32";
        readonly internalType: "bytes32";
    }];
    readonly outputs: readonly [];
    readonly stateMutability: "payable";
}, {
    readonly type: "function";
    readonly name: "recipient";
    readonly inputs: readonly [];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "address";
        readonly internalType: "address payable";
    }];
    readonly stateMutability: "view";
}, {
    readonly type: "event";
    readonly name: "Paid";
    readonly inputs: readonly [{
        readonly name: "payer";
        readonly type: "address";
        readonly indexed: true;
        readonly internalType: "address";
    }, {
        readonly name: "product";
        readonly type: "uint256";
        readonly indexed: true;
        readonly internalType: "uint256";
    }, {
        readonly name: "ref";
        readonly type: "bytes32";
        readonly indexed: true;
        readonly internalType: "bytes32";
    }, {
        readonly name: "amount";
        readonly type: "uint256";
        readonly indexed: false;
        readonly internalType: "uint256";
    }];
    readonly anonymous: false;
}, {
    readonly type: "error";
    readonly name: "TransferFailed";
    readonly inputs: readonly [];
}, {
    readonly type: "error";
    readonly name: "ZeroRecipient";
    readonly inputs: readonly [];
}, {
    readonly type: "error";
    readonly name: "ZeroValue";
    readonly inputs: readonly [];
}];
