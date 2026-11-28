// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @dev Test double: MockERC20 behaviour plus the ability to make transfers TO a chosen
/// address either revert (`blocked`) or return false (`softBlocked`), like a USDC blocklist.
contract BlockableERC20 {
    string public name = "USDC";
    string public symbol = "USDC";
    uint8 public decimals = 6;
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;
    mapping(address => bool) public blocked;
    mapping(address => bool) public softBlocked;

    function setBlocked(address who, bool v) external {
        blocked[who] = v;
    }

    function setSoftBlocked(address who, bool v) external {
        softBlocked[who] = v;
    }

    function mint(address to, uint256 amount) external {
        balanceOf[to] += amount;
    }

    function approve(address spender, uint256 amount) external returns (bool) {
        allowance[msg.sender][spender] = amount;
        return true;
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        require(!blocked[to], "blocked");
        if (softBlocked[to]) return false;
        balanceOf[msg.sender] -= amount;
        balanceOf[to] += amount;
        return true;
    }

    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        require(!blocked[to], "blocked");
        if (softBlocked[to]) return false;
        uint256 allowed = allowance[from][msg.sender];
        if (allowed != type(uint256).max) allowance[from][msg.sender] = allowed - amount;
        balanceOf[from] -= amount;
        balanceOf[to] += amount;
        return true;
    }
}
