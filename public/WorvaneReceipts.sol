// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

/// @title Worvane receipts
/// @notice One page for each hour with work in it. A page is the Merkle root of that hour's receipts.
/// A page is added once and can never be changed or removed, not even by the owner. The contract takes no money.
contract WorvaneReceipts {
    struct Page {
        bytes32 root;
        uint32 count;
        uint64 from;
        uint64 to;
        uint64 sealedAt;
    }

    address public owner;
    address public nextOwner;
    /// @notice The wallet of the server. It can add pages and nothing else.
    address public sealer;
    Page[] private book;

    event Sealed(uint256 indexed id, bytes32 root, uint32 count, uint64 from, uint64 to);
    event SealerChanged(address indexed sealer);
    event OwnerChanged(address indexed owner);

    error NotAllowed();
    error NotNext();
    error Empty();

    constructor(address owner_, address sealer_) {
        if (owner_ == address(0) || sealer_ == address(0)) revert Empty();
        owner = owner_;
        sealer = sealer_;
        emit OwnerChanged(owner_);
        emit SealerChanged(sealer_);
    }

    /// @param id The number of the page. It has to be the next one, so that a page sent twice is added once.
    function seal(uint256 id, bytes32 root, uint32 count, uint64 from, uint64 to) external {
        if (msg.sender != sealer) revert NotAllowed();
        if (id != book.length) revert NotNext();
        if (root == 0 || count == 0 || to < from) revert Empty();
        book.push(Page(root, count, from, to, uint64(block.timestamp)));
        emit Sealed(id, root, count, from, to);
    }

    function total() external view returns (uint256) {
        return book.length;
    }

    function page(uint256 id) external view returns (Page memory) {
        return book[id];
    }

    /// @notice Whether a receipt is on a page. Pairs are sorted before they are hashed.
    function check(uint256 id, bytes32 leaf, bytes32[] calldata proof) external view returns (bool) {
        bytes32 h = leaf;
        for (uint256 i = 0; i < proof.length; i++) {
            bytes32 p = proof[i];
            h = h < p ? keccak256(abi.encodePacked(h, p)) : keccak256(abi.encodePacked(p, h));
        }
        return h == book[id].root;
    }

    function setSealer(address sealer_) external {
        if (msg.sender != owner) revert NotAllowed();
        if (sealer_ == address(0)) revert Empty();
        sealer = sealer_;
        emit SealerChanged(sealer_);
    }

    function handOver(address next) external {
        if (msg.sender != owner) revert NotAllowed();
        nextOwner = next;
    }

    function takeOver() external {
        if (msg.sender != nextOwner) revert NotAllowed();
        owner = nextOwner;
        nextOwner = address(0);
        emit OwnerChanged(owner);
    }
}
